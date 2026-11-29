// historialService.ts
// Servicio del historial de cada recurso: entrega los registros de cada
// cambio de estado, entrada, salida, cambio de ubicación y alta.
// Desde la EVA3 los registros los crea y los guarda Django (/api/movimientos/):
// el front solo los LEE y, después de guardar un cambio, vuelve a pedirlos.
// OJO: este archivo todavía importa firebase/firestore, solo por
// agregarRegistroAlLote, que usa la carga desde Excel (importacionService)
// hasta que J9 la pase al back.
// Cubre: HU-06 (historial de movimientos, CA-06.1 y CA-06.3), RF-04, RF-13,
//        RF-10 (cambio de ubicación), RNF-06, EVA3 J8 (conexión con el back)

// RNF-06 pide que el historial "no se pierda ni se sobrescriba".
// Por eso este servicio SOLO tiene funciones para AGREGAR y LEER registros.
// No existe ninguna función para borrar ni para modificar un registro, y
// el back responde 405 si alguien lo intenta (solo acepta GET y POST).

import type { CambioEstado, TipoMovimiento, TipoEntrada, TipoSalida } from '../types/CambioEstado';
import type { EstadoRecurso } from '../types/Recurso';
import { pedirTodasLasPaginas, ErrorApi } from './api';
import { obtenerFechaActual } from '../utils/fechas';
import { textoEstado } from '../utils/inventario';
import { estadoNuevoDeSalida } from '../utils/historial';
import { doc } from 'firebase/firestore';
import type { WriteBatch } from 'firebase/firestore';
import { baseDatos } from './firebase';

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

// ----------------------------------------------------------------------
// Funciones que todavía usa la carga desde Excel (importacionService).
// Se quitan en J9, cuando la importación use /api/recursos/importar/.
// ----------------------------------------------------------------------

// obtenerSiguienteId
// No recibe nada. Devuelve el id para un registro nuevo: el mayor que
// exista más 1. Si dos personas guardan justo al mismo tiempo podrían
// calcular el mismo id; en ese caso las reglas de J27 rechazan el segundo
// (no se puede sobrescribir un registro) y el formulario muestra un error.
function obtenerSiguienteId(): number {
  let mayorId = 0;
  for (const registro of listaHistorial) {
    if (registro.id > mayorId) {
      mayorId = registro.id;
    }
  }
  return mayorId + 1;
}

// crearRegistroCambioEstado
// Recibe: el id del recurso, los dos estados, la cantidad, el motivo y el
//         nombre del usuario conectado que hizo el cambio. Opcionalmente, el
//         número de serie de la unidad afectada (HU-12).
// Devuelve: el registro listo para guardar (con id, fecha y usuario).
// OJO: solo lo CREA, no lo guarda. Lo guarda recursosService junto con el
// cambio del recurso (ver agregarRegistroAlLote), para que se guarden juntos.
export function crearRegistroCambioEstado(
  recursoId: number,
  estadoAnterior: EstadoRecurso,
  estadoNuevo: EstadoRecurso,
  cantidad: number,
  motivo: string,
  nombreUsuario: string,
  unidad?: string,
): CambioEstado {
  return {
    id: obtenerSiguienteId(),
    tipo: 'cambio_estado',
    recursoId: recursoId,
    fecha: obtenerFechaActual(),
    estadoAnterior: estadoAnterior,
    estadoNuevo: estadoNuevo,
    cantidad: cantidad,
    motivo: motivo.trim(), // trim() quita espacios sobrantes al inicio y al final
    usuario: nombreUsuario,
    valorAnterior: textoEstado(estadoAnterior),
    valorNuevo: textoEstado(estadoNuevo),
    unidad: unidad,
  };
}

// crearRegistroAlta
// Recibe: el id del recurso nuevo, sus unidades iniciales, el nombre del
//         usuario conectado y, si se quiere, un motivo distinto al normal
//         (la carga desde Excel escribe "Carga inicial desde la planilla Excel").
// Devuelve: el registro listo para guardar, con tipo 'alta'. Así el
// historial de cada recurso empieza el día en que se agregó (RNF-06).
export function crearRegistroAlta(
  recursoId: number,
  cantidad: number,
  nombreUsuario: string,
  motivo: string = 'Alta del recurso en el inventario',
): CambioEstado {
  return {
    id: obtenerSiguienteId(),
    tipo: 'alta',
    recursoId: recursoId,
    fecha: obtenerFechaActual(),
    // Las unidades iniciales entran como "disponible"
    estadoAnterior: 'disponible',
    estadoNuevo: 'disponible',
    cantidad: cantidad,
    motivo: motivo,
    usuario: nombreUsuario,
    valorNuevo: textoEstado('disponible'),
  };
}

// crearRegistroEntrada
// Recibe: el id del recurso, el tipo de entrada (adquisición, préstamo o
//         reposición), cuántas unidades llegan, el motivo, el usuario, la
//         fecha en que ocurrió y, si tiene número de serie, el de la unidad.
// Devuelve: el registro listo para guardar, con tipo 'entrada' (HU-14).
// Los registros antiguos de reposición siguen existiendo como 'reposicion'
// porque el historial no se puede modificar.
export function crearRegistroEntrada(
  recursoId: number,
  subtipo: TipoEntrada,
  cantidad: number,
  motivo: string,
  nombreUsuario: string,
  fechaMovimiento: string,
  unidad?: string,
): CambioEstado {
  return {
    id: obtenerSiguienteId(),
    tipo: 'entrada',
    recursoId: recursoId,
    fecha: obtenerFechaActual(),
    // Las unidades que entran no vienen de ningún estado: quedan "disponible"
    estadoAnterior: 'disponible',
    estadoNuevo: 'disponible',
    cantidad: cantidad,
    motivo: motivo.trim(),
    usuario: nombreUsuario,
    valorNuevo: textoEstado('disponible'),
    unidad: unidad,
    subtipo: subtipo,
    fechaMovimiento: fechaMovimiento,
  };
}

// crearRegistroSalida
// Recibe: el id del recurso, el tipo de salida (daño reparable o
//         irreparable), el estado desde el que salen las unidades, cuántas,
//         el motivo, el usuario y, si se indicó, el número de serie.
// Devuelve: el registro listo para guardar, con tipo 'salida'. El daño
// reparable deja la unidad "en mantención" y el irreparable "dado de baja".
// La usa registrarSalida (movimientosService, HU-14).
export function crearRegistroSalida(
  recursoId: number,
  subtipo: TipoSalida,
  estadoOrigen: EstadoRecurso,
  cantidad: number,
  motivo: string,
  nombreUsuario: string,
  unidad?: string,
): CambioEstado {
  const estadoNuevo = estadoNuevoDeSalida(subtipo);
  return {
    id: obtenerSiguienteId(),
    tipo: 'salida',
    recursoId: recursoId,
    fecha: obtenerFechaActual(),
    estadoAnterior: estadoOrigen,
    estadoNuevo: estadoNuevo,
    cantidad: cantidad,
    motivo: motivo.trim(),
    usuario: nombreUsuario,
    valorAnterior: textoEstado(estadoOrigen),
    valorNuevo: textoEstado(estadoNuevo),
    unidad: unidad,
    subtipo: subtipo,
  };
}

// crearRegistroCambioUbicacion
// Recibe: el id del recurso, el código de la ubicación anterior, el de la
//         nueva, el motivo y el usuario.
// Devuelve: el registro listo para guardar, con tipo 'cambio_ubicacion'.
// Guarda la ubicación anterior y la nueva (CA-11.3). Lo usará HU-11.
export function crearRegistroCambioUbicacion(
  recursoId: number,
  codigoAnterior: string,
  codigoNuevo: string,
  motivo: string,
  nombreUsuario: string,
): CambioEstado {
  return {
    id: obtenerSiguienteId(),
    tipo: 'cambio_ubicacion',
    recursoId: recursoId,
    fecha: obtenerFechaActual(),
    // Cambiar de lugar no cambia el estado de las unidades
    estadoAnterior: 'disponible',
    estadoNuevo: 'disponible',
    cantidad: 0,
    motivo: motivo.trim(),
    usuario: nombreUsuario,
    valorAnterior: codigoAnterior,
    valorNuevo: codigoNuevo,
  };
}

// asignarIdsSeguidos
// Recibe: varios registros recién creados (que todavía no están en la memoria).
// No devuelve nada. Como todos calcularon "el mayor id + 1" sobre la misma
// memoria, tendrían el MISMO id: cada uno toma el siguiente al del anterior
// para que no se pisen al guardarlos juntos.
export function asignarIdsSeguidos(registros: CambioEstado[]): void {
  for (let i = 1; i < registros.length; i++) {
    registros[i].id = registros[i - 1].id + 1;
  }
}

// agregarRegistroAlLote
// Recibe: un lote de escrituras (writeBatch) y un registro.
// No devuelve nada: agrega "guardar este registro" al lote. El lote se
// envía después, en recursosService, junto con el cambio del recurso.
// Así este servicio sigue siendo el único que sabe que la colección se
// llama "historial".
export function agregarRegistroAlLote(lote: WriteBatch, registro: CambioEstado): void {
  lote.set(doc(baseDatos, 'historial', String(registro.id)), registro);
}

// agregarRegistroEnMemoria
// Recibe: un registro que YA se guardó en Firestore.
// Lo agrega al final de la copia en memoria, para que se vea en la ficha
// sin tener que volver a descargar todo.
export function agregarRegistroEnMemoria(registro: CambioEstado): void {
  // push() agrega el registro AL FINAL de la lista (no reemplaza nada)
  listaHistorial.push(registro);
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
