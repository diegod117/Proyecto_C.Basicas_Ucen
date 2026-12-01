// movimientosService.ts
// Servicio de entradas, salidas y cambios de ubicación de un recurso.
// Desde la EVA3 (J8) cada movimiento se manda a la API de Django
// (POST /api/movimientos/): el back revisa las reglas, cambia las unidades o
// las cantidades y crea el registro del historial, todo junto.
// Después el front vuelve a pedir el recurso y su historial: así las cantidades
// las calcula SIEMPRE Django y el front no puede quedar desfasado (plan-eva3).
// Cubre: HU-14, RF-13 (entradas y salidas), HU-06 (quedan en el historial),
//        HU-12 (las unidades nuevas llevan número de serie),
//        HU-11, RF-10 (cambiar la ubicación),
//        ajuste de inventario (botón "Editar", EVA3)
// Los cambios de estado (HU-02) están en cambioEstadoService.ts, y lo común
// (mandar los movimientos y volver a pedir el recurso) en registroMovimientos.ts.

import type { Ubicacion, EstadoRecurso, CantidadesPorEstado } from '../types/Recurso';
import type { TipoEntrada, TipoSalida } from '../types/CambioEstado';
import type { CuerpoMovimiento } from '../types/InventarioApi';
import { pedirApi } from './api';
import { obtenerRecursoPorId } from './recursosService';
import { buscarIdSala } from './configuracionService';
import { registrarMovimientos, buscarIdUnidad, actualizarRecursoEHistorial } from './registroMovimientos';
import { textoSubtipo } from '../utils/historial';

// registrarEntrada
// Recibe: el id del recurso, el tipo de entrada, la cantidad, la fecha en que
//         ocurrió, la observación (puede ir vacía) y los números de serie de las
//         unidades nuevas (solo si el recurso tiene unidades).
// Devuelve: una Promise<boolean>: true si se guardó, false si no.
// Las unidades nuevas entran como "disponible" (CA-14.1). Con unidades, se
// manda un movimiento por cada número, así cada una queda en el historial.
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
    for (const numero of numerosNuevos.slice(0, cantidad)) {
      cuerpos.push({
        tipo: 'entrada', recurso: idRecurso, subtipo: tipo, motivo: motivo,
        fecha_movimiento: fechaMovimiento, numero_unidad_nueva: numero.trim(),
      });
    }
  } else {
    cuerpos.push({
      tipo: 'entrada', recurso: idRecurso, subtipo: tipo, motivo: motivo,
      fecha_movimiento: fechaMovimiento, cantidad: cantidad,
    });
  }
  return registrarMovimientos(idRecurso, cuerpos);
}

// registrarSalida
// Recibe: el id del recurso, el tipo de salida, los números de serie marcados
//         (si el recurso tiene unidades), el estado de origen y la cantidad
//         (si no tiene unidades) y el motivo.
// Devuelve: una Promise<boolean>: true si se guardó, false si no.
// Django deja el daño reparable "en mantención" y el irreparable "dado de baja" (CA-14.2).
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
    for (const numero of numerosMarcados) {
      const idUnidad = buscarIdUnidad(idRecurso, numero);
      if (idUnidad === undefined) {
        return false; // ese número no existe en este recurso
      }
      cuerpos.push({ tipo: 'salida', recurso: idRecurso, subtipo: tipo, motivo: motivo, unidad: idUnidad });
    }
    if (cuerpos.length === 0) {
      return false; // no se marcó ninguna unidad
    }
  } else {
    cuerpos.push({
      tipo: 'salida', recurso: idRecurso, subtipo: tipo, motivo: motivo,
      estado_anterior: estadoOrigen, cantidad: cantidad,
    });
  }
  return registrarMovimientos(idRecurso, cuerpos);
}

// cambiarUbicacion
// Recibe: el id del recurso, la ubicación nueva (ya validada) y el motivo (puede ir vacío).
// Devuelve: una Promise<boolean>: true si se guardó, false si no.
// Se edita el recurso con PATCH (solo los campos que cambian). Si la ubicación
// cambió, Django deja solo el registro en el historial con la ubicación anterior,
// la nueva y el motivo (CA-11.3). Las cantidades, unidades y reservas no cambian.
export async function cambiarUbicacion(
  idRecurso: number,
  nuevaUbicacion: Ubicacion,
  motivo: string,
): Promise<boolean> {
  const idSala = buscarIdSala(nuevaUbicacion.torre + nuevaUbicacion.sala);
  if (idSala === undefined) {
    return false;
  }

  // Si no escribió motivo, el historial dice "Cambio de ubicación"
  let motivoFinal = motivo.trim();
  if (motivoFinal === '') {
    motivoFinal = 'Cambio de ubicación';
  }

  try {
    await pedirApi('/recursos/' + idRecurso + '/', 'PATCH', {
      sala: idSala,
      bodega: nuevaUbicacion.bodega,
      mueble: nuevaUbicacion.mueble,
      motivo: motivoFinal,
    });
  } catch (error) {
    console.error('Error al cambiar la ubicación:', error);
    return false;
  }

  await actualizarRecursoEHistorial(idRecurso);
  return true;
}

// ajustarCantidades
// Recibe: el id del recurso, las cantidades reales de cada estado (ya validadas)
//         y el motivo del ajuste.
// Devuelve: una Promise<boolean>: true si se guardó, false si no.
// Se usa al revisar el inventario real: el back deja el recurso con estas
// cantidades y guarda en el historial las de antes y las de después.
// Solo sirve para recursos SIN n° de serie (en los otros se cambia cada unidad).
export async function ajustarCantidades(
  idRecurso: number,
  cantidades: CantidadesPorEstado,
  motivo: string,
): Promise<boolean> {
  return registrarMovimientos(idRecurso, [
    {
      tipo: 'ajuste',
      recurso: idRecurso,
      motivo: motivo.trim(),
      cantidad_disponible: cantidades.disponible,
      cantidad_en_uso: cantidades.en_uso,
      cantidad_danado: cantidades.danado,
      cantidad_en_mantencion: cantidades.en_mantencion,
      cantidad_dado_de_baja: cantidades.dado_de_baja,
    },
  ]);
}
