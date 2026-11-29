// historialService.ts
// Servicio del historial de cada recurso: entrega los registros de cada
// cambio de estado, entrada, salida, cambio de ubicación y alta.
// (Desde J9 la carga desde Excel también guarda en el back, así que este
// archivo ya no usa Firestore.)
// Desde la EVA3 los registros los crea y los guarda Django (/api/movimientos/):
// el front solo los LEE y, después de guardar un cambio, vuelve a pedirlos.
// Cubre: HU-06 (historial de movimientos, CA-06.1 y CA-06.3), RF-04, RF-13,
//        RF-10 (cambio de ubicación), RNF-06, EVA3 J8 (conexión con el back)

// RNF-06 pide que el historial "no se pierda ni se sobrescriba".
// Por eso este servicio SOLO tiene funciones para LEER registros (los crea el back).
// No existe ninguna función para borrar ni para modificar un registro, y
// el back responde 405 si alguien lo intenta (solo acepta GET y POST).

import type { CambioEstado, TipoMovimiento, TipoEntrada, TipoSalida } from '../types/CambioEstado';
import type { EstadoRecurso } from '../types/Recurso';
import { pedirTodasLasPaginas, ErrorApi } from './api';

// Forma de un movimiento en el JSON de Django (MovimientoSerializer).
// Los campos vacíos llegan como '' (texto vacío) o null, no se omiten.
interface MovimientoApi {
  id: number;
  tipo: TipoMovimiento;
  subtipo: string; // '' si no es entrada ni salida
  recurso: number; // id del recurso
  unidad_numero: string; // n° de serie de la unidad, o ''
  estado_anterior: string; // '' en una entrada o un cambio de ubicación
  estado_nuevo: string;
  cantidad: number;
  motivo: string;
  valor_anterior: string;
  valor_nuevo: string;
  fecha: string; // "2026-11-28T11:20:05.123456-03:00" (hora de Chile)
  fecha_movimiento: string | null; // "2026-11-27", o null
  usuario_nombre: string;
}

// COPIA EN MEMORIA del historial. Parte vacía y se llena con cargarHistorial()
// al iniciar sesión. Va ordenada del registro más antiguo al más nuevo (por id).
const listaHistorial: CambioEstado[] = [];

// textoOVacio
// Recibe: un texto del back. Devuelve: el texto, o undefined si venía vacío.
// Así los campos opcionales quedan igual que antes (sin valor) y la tabla
// del historial no muestra cosas vacías.
function textoOVacio(texto: string): string | undefined {
  if (texto === '') {
    return undefined;
  }
  return texto;
}

// estadoODisponible
// Recibe: un estado del back. Devuelve: el mismo estado, o 'disponible' si
// venía vacío. En el front el estado es obligatorio: las entradas y los
// cambios de ubicación siempre se guardaron con 'disponible' (ver CambioEstado.ts).
function estadoODisponible(estado: string): EstadoRecurso {
  if (estado === '') {
    return 'disponible';
  }
  return estado as EstadoRecurso;
}

// convertirFecha
// Recibe: la fecha ISO del back, ej: "2026-11-28T11:20:05.123456-03:00".
// Devuelve: "2026-11-28 11:20", el formato que usa el front.
// Django ya la entrega en hora de Chile (TIME_ZONE del back, por eso termina
// en -03:00), así que basta con cortar el texto: los 10 primeros caracteres
// son la fecha y del 11 al 16 la hora y los minutos.
function convertirFecha(fechaIso: string): string {
  return fechaIso.slice(0, 10) + ' ' + fechaIso.slice(11, 16);
}

// convertirMovimiento ("adaptador")
// Recibe: un movimiento tal como lo manda el back.
// Devuelve: el registro con la forma de CambioEstado (la que usa la ficha).
function convertirMovimiento(datos: unknown): CambioEstado {
  const movimientoApi = datos as MovimientoApi;

  const registro: CambioEstado = {
    id: movimientoApi.id,
    tipo: movimientoApi.tipo,
    recursoId: movimientoApi.recurso,
    fecha: convertirFecha(movimientoApi.fecha),
    estadoAnterior: estadoODisponible(movimientoApi.estado_anterior),
    estadoNuevo: estadoODisponible(movimientoApi.estado_nuevo),
    cantidad: movimientoApi.cantidad,
    motivo: movimientoApi.motivo,
    usuario: movimientoApi.usuario_nombre,
    valorAnterior: textoOVacio(movimientoApi.valor_anterior),
    valorNuevo: textoOVacio(movimientoApi.valor_nuevo),
    unidad: textoOVacio(movimientoApi.unidad_numero),
  };

  if (movimientoApi.subtipo !== '') {
    registro.subtipo = movimientoApi.subtipo as TipoEntrada | TipoSalida;
  }
  if (movimientoApi.fecha_movimiento !== null) {
    registro.fechaMovimiento = movimientoApi.fecha_movimiento;
  }
  return registro;
}

// ordenarPorId
// Ordena la memoria del más antiguo al más nuevo (los ids del back van en
// aumento). Es importante: obtenerHistorialDeRecurso() cuenta con que los
// últimos de la lista sean los más nuevos. El back los manda al revés.
function ordenarPorId(): void {
  listaHistorial.sort(function (a, b) {
    return a.id - b.id;
  });
}

// cargarHistorial
// No recibe nada. Pide TODOS los movimientos al back y llena la memoria.
// La llama cargarTodosLosDatos() (cargaDatos.ts) al iniciar sesión.
// El back no deja que el docente lea el historial (responde 403): en ese
// caso la lista queda vacía y la ficha muestra que no hay cambios, sin error.
export async function cargarHistorial(): Promise<void> {
  listaHistorial.splice(0, listaHistorial.length);

  let movimientos: unknown[] = [];
  try {
    movimientos = await pedirTodasLasPaginas('/movimientos/');
  } catch (error) {
    if (error instanceof ErrorApi && error.estado === 403) {
      return; // docente: no tiene permiso, se queda sin historial
    }
    throw error; // cualquier otro error sí lo muestra cargaDatos.ts
  }

  for (const movimiento of movimientos) {
    listaHistorial.push(convertirMovimiento(movimiento));
  }
  ordenarPorId();
}

// recargarHistorialDeRecurso
// Recibe: el id de un recurso al que se le acaba de guardar un cambio.
// Devuelve: una promesa sin valor. Vuelve a pedir al back SOLO el historial
// de ese recurso (/movimientos/?recurso=id): saca de la memoria los registros
// viejos de ese recurso, agrega los que llegaron y reordena toda la lista.
// Si falla, solo avisa en la consola: el cambio ya quedó guardado en el back.
export async function recargarHistorialDeRecurso(recursoId: number): Promise<void> {
  let movimientos: unknown[] = [];
  try {
    movimientos = await pedirTodasLasPaginas('/movimientos/?recurso=' + recursoId);
  } catch (error) {
    console.error('No se pudo volver a pedir el historial del recurso:', error);
    return;
  }

  // Recorremos de atrás hacia adelante para poder borrar con splice sin
  // saltarnos elementos (al borrar uno, los de más adelante se corren).
  for (let i = listaHistorial.length - 1; i >= 0; i--) {
    if (listaHistorial[i].recursoId === recursoId) {
      listaHistorial.splice(i, 1);
    }
  }
  for (const movimiento of movimientos) {
    listaHistorial.push(convertirMovimiento(movimiento));
  }
  ordenarPorId();
}

// obtenerHistorialDeRecurso
// Recibe: el id de un recurso.
// Devuelve: los cambios de ESE recurso, del más reciente al más antiguo.
export function obtenerHistorialDeRecurso(recursoId: number): CambioEstado[] {
  const historialDelRecurso: CambioEstado[] = [];

  // Recorremos la lista DE ATRÁS HACIA ADELANTE: como los registros se
  // agregan al final, los últimos son los más recientes. Así el resultado
  // queda ordenado del más nuevo al más viejo, sin tener que ordenarlo.
  for (let i = listaHistorial.length - 1; i >= 0; i--) {
    const registro = listaHistorial[i];
    if (registro.recursoId === recursoId) {
      historialDelRecurso.push(registro);
    }
  }

  return historialDelRecurso;
}
