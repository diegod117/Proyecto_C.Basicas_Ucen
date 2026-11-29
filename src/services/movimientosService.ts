// movimientosService.ts
// Servicio de entradas, salidas y cambios de ubicación de un recurso.
// Desde la EVA3 cada movimiento se envía al back (POST /api/movimientos/):
// Django revisa las reglas, cambia las cantidades o las unidades y guarda
// el registro del historial con el usuario del token. Después el front
// vuelve a pedir el recurso y su historial (no calcula nada por su cuenta).
// Cubre: HU-14, RF-13 (entradas y salidas), HU-06 (quedan en el historial),
//        HU-12 (las unidades nuevas llevan número de serie),
//        HU-11, RF-10 (cambiar la ubicación), EVA3 J8 (conexión con el back)

import type { Recurso, Ubicacion, EstadoRecurso } from '../types/Recurso';
import type { TipoEntrada, TipoSalida } from '../types/CambioEstado';
import { pedirApi } from './api';
import { obtenerRecursoPorId, volverAPedirRecurso } from './recursosService';
import { recargarHistorialDeRecurso } from './historialService';
import { obtenerIdSala } from './configuracionService';
import { textoSubtipo } from '../utils/historial';

// Lo que se envía en un POST /api/movimientos/ (ver MovimientoSerializer del
// back). Los campos con "?" solo van en algunos tipos de movimiento.
// La usa también cambioEstadoService.ts.
export interface CuerpoMovimiento {
  tipo: 'cambio_estado' | 'entrada' | 'salida';
  recurso: number; // id del recurso
  motivo: string;
  subtipo?: TipoEntrada | TipoSalida;
  unidad?: number; // id de la unidad (equipos e instrumentos)
  numero_unidad_nueva?: string; // n° de serie de la unidad que entra
  estado_anterior?: EstadoRecurso; // insumos, reactivos...
  estado_nuevo?: EstadoRecurso;
  cantidad?: number;
  fecha_movimiento?: string; // "AAAA-MM-DD"
}

// guardarMovimientos
// Recibe: el id del recurso y la lista de movimientos a enviar.
// Devuelve: una Promise<boolean>: true si el back guardó TODOS.
// En el back cada movimiento de un equipo mueve UNA unidad, así que marcar
// 3 unidades son 3 POST, uno detrás de otro. Si uno falla se detiene ahí
// (los anteriores ya quedaron guardados). Pase lo que pase, al final se
// vuelve a pedir el recurso y su historial: la pantalla muestra lo real.
export async function guardarMovimientos(idRecurso: number, cuerpos: CuerpoMovimiento[]): Promise<boolean> {
  let seGuardoTodo = true;
  for (const cuerpo of cuerpos) {
    try {
      await pedirApi('/movimientos/', 'POST', cuerpo);
    } catch (error) {
      // El mensaje del back (ej: "Solo hay 1 unidad(es)...") queda en la consola
      console.error('Error al guardar el movimiento:', error);
      seGuardoTodo = false;
      break; // no seguimos con los que faltan
    }
  }

  await volverAPedirRecurso(idRecurso);
  await recargarHistorialDeRecurso(idRecurso);
  return seGuardoTodo;
}

// buscarIdsUnidades
// Recibe: un recurso con unidades y los números de serie marcados.
// Devuelve: los ids de Django de esas unidades, en el mismo orden, o null
// si no se marcó ninguna o si algún número no es de este recurso.
// Se revisa ANTES de enviar nada al back (también lo usa cambioEstadoService).
export function buscarIdsUnidades(recurso: Recurso, numeros: string[]): number[] | null {
  if (recurso.unidades === undefined || numeros.length === 0) {
    return null;
  }
  const ids: number[] = [];
  for (const numero of numeros) {
    let idEncontrado: number | undefined = undefined;
    for (const unidad of recurso.unidades) {
      if (unidad.numero === numero) {
        idEncontrado = unidad.id;
      }
    }
    if (idEncontrado === undefined) {
      return null; // ese número no existe en el recurso
    }
    ids.push(idEncontrado);
  }
  return ids;
}

// registrarEntrada
// Recibe: el id del recurso, el tipo de entrada, la cantidad, la fecha en que
//         ocurrió, la observación (puede ir vacía) y los números de serie de
//         las unidades nuevas (solo si el recurso tiene unidades).
// Devuelve: una Promise<boolean>: true si se guardó, false si no.
// El back suma al disponible o crea las unidades nuevas (CA-14.1).
export async function registrarEntrada(
  idRecurso: number,
  tipo: TipoEntrada,
  cantidad: number,
  fechaMovimiento: string,
  observacion: string,
  numerosNuevos: string[],
): Promise<boolean> {
  const recurso = obtenerRecursoPorId(idRecurso);
  if (recurso === undefined || cantidad < 1) {
    return false;
  }

  // Si no escribió observación, el motivo del historial es el tipo ("Préstamo")
  let motivo = observacion.trim();
  if (motivo === '') {
    motivo = textoSubtipo(tipo);
  }

  const cuerpos: CuerpoMovimiento[] = [];
  if (recurso.unidades !== undefined) {
    // Con unidades: un movimiento por cada número de serie nuevo
    for (const numero of numerosNuevos.slice(0, cantidad)) {
      cuerpos.push({
        tipo: 'entrada', recurso: idRecurso, subtipo: tipo, motivo: motivo,
        fecha_movimiento: fechaMovimiento, numero_unidad_nueva: numero.trim(),
      });
    }
    if (cuerpos.length !== cantidad) {
      return false; // faltan números de serie
    }
  } else {
    cuerpos.push({
      tipo: 'entrada', recurso: idRecurso, subtipo: tipo, motivo: motivo,
      fecha_movimiento: fechaMovimiento, cantidad: cantidad,
    });
  }
  return guardarMovimientos(idRecurso, cuerpos);
}

// registrarSalida
// Recibe: el id del recurso, el tipo de salida, los números de serie marcados
//         (si el recurso tiene unidades), el estado de origen y la cantidad
//         (si no tiene unidades) y el motivo.
// Devuelve: una Promise<boolean>: true si se guardó, false si no.
// El back deja las unidades "en mantención" (daño reparable) o "dado de
// baja" (irreparable), CA-14.2, y guarda cada salida en el historial (CA-14.3).
export async function registrarSalida(
  idRecurso: number,
  tipo: TipoSalida,
  numerosMarcados: string[],
  estadoOrigen: EstadoRecurso,
  cantidad: number,
  motivo: string,
): Promise<boolean> {
  const recurso = obtenerRecursoPorId(idRecurso);
  if (recurso === undefined) {
    return false;
  }

  const cuerpos: CuerpoMovimiento[] = [];
  if (recurso.unidades !== undefined) {
    const idsUnidades = buscarIdsUnidades(recurso, numerosMarcados);
    if (idsUnidades === null) {
      return false; // no se marcó nada, o algún número no existe en este recurso
    }
    for (const idUnidad of idsUnidades) {
      cuerpos.push({ tipo: 'salida', recurso: idRecurso, subtipo: tipo, unidad: idUnidad, motivo: motivo });
    }
  } else {
    if (cantidad < 1 || cantidad > recurso.cantidades[estadoOrigen]) {
      return false;
    }
    cuerpos.push({
      tipo: 'salida', recurso: idRecurso, subtipo: tipo,
      estado_anterior: estadoOrigen, cantidad: cantidad, motivo: motivo,
    });
  }
  return guardarMovimientos(idRecurso, cuerpos);
}

// cambiarUbicacion
// Recibe: el id del recurso, la ubicación nueva (ya validada) y el motivo
//         (puede ir vacío).
// Devuelve: una Promise<boolean>: true si se guardó, false si no.
// Se edita el recurso (PATCH /recursos/id/) con la sala, la bodega y el
// mueble nuevos. El back arma el código y guarda solo el registro del
// historial con la ubicación anterior y la nueva (CA-11.3).
// OJO: el motivo se envía, pero por ahora el back lo ignora (no es un campo
// del recurso), así que no queda en el historial. Está pendiente en el back;
// cuando lo reciba, este código no tendrá que cambiar.
export async function cambiarUbicacion(
  idRecurso: number,
  nuevaUbicacion: Ubicacion,
  motivo: string,
): Promise<boolean> {
  const idSala = obtenerIdSala(nuevaUbicacion.torre, nuevaUbicacion.sala);
  if (obtenerRecursoPorId(idRecurso) === undefined || idSala === undefined) {
    return false;
  }

  let seGuardo = true;
  try {
    await pedirApi('/recursos/' + idRecurso + '/', 'PATCH', {
      sala: idSala,
      bodega: nuevaUbicacion.bodega,
      mueble: nuevaUbicacion.mueble,
      motivo: motivo.trim(),
    });
  } catch (error) {
    console.error('Error al cambiar la ubicación:', error);
    seGuardo = false;
  }

  await volverAPedirRecurso(idRecurso);
  await recargarHistorialDeRecurso(idRecurso);
  return seGuardo;
}
