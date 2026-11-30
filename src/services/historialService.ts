// historialService.ts
// Servicio del historial de estados: guarda y entrega los registros de
// cada cambio de estado de los recursos.
// Desde la EVA3 (J8) los registros los guarda Django: cada vez que se registra
// un movimiento (POST /api/movimientos/) el back crea el registro y aplica el
// cambio. Aquí se LEEN con GET /api/movimientos/ y se pasan al tipo CambioEstado
// con adaptadorMovimiento.ts.
// Cubre: HU-06 (historial de movimientos), RF-04 (reposición), RF-13 (entradas y salidas),
//        RF-10 (cambio de ubicación), RNF-06

// RNF-06 pide que el historial "no se pierda ni se sobrescriba".
// Por eso este servicio SOLO LEE registros (los crea el back al registrar un movimiento).
// No existe ninguna función para borrar ni para modificar un registro:
// si alguien se equivoca, se registra un cambio nuevo que lo corrija.
// El back tampoco lo permite: /api/movimientos/ no acepta PUT, PATCH ni DELETE (405).

import type { CambioEstado } from '../types/CambioEstado';
import type { MovimientoApi } from '../types/InventarioApi';
import { pedirTodasLasPaginas, ErrorApi } from './api';
import { convertirMovimiento } from './adaptadorMovimiento';

// COPIA EN MEMORIA del historial que entrega el back. Parte vacía y se llena
// con cargarHistorial() al iniciar sesión. Va ordenada del registro más
// antiguo al más nuevo (por id).
const listaHistorial: CambioEstado[] = [];

// ordenarPorId
// Ordena del más antiguo al más nuevo. Es importante: obtenerHistorialDeRecurso()
// cuenta con que los últimos de la lista sean los más nuevos.
function ordenarPorId(): void {
  listaHistorial.sort(function (a, b) {
    return a.id - b.id;
  });
}

// pedirMovimientos
// Recibe: la ruta de los movimientos (todos, o los de un recurso con ?recurso=).
// Devuelve: los registros ya convertidos. El docente recibe 403 (no ve el
// historial, RNF-03): no es un error, se devuelve una lista vacía.
async function pedirMovimientos(ruta: string): Promise<CambioEstado[]> {
  const registros: CambioEstado[] = [];
  let lista: unknown[] = [];
  try {
    lista = await pedirTodasLasPaginas(ruta);
  } catch (error) {
    if (error instanceof ErrorApi && error.estado === 403) {
      return registros;
    }
    throw error;
  }
  for (const elemento of lista) {
    registros.push(convertirMovimiento(elemento as MovimientoApi));
  }
  return registros;
}

// cargarHistorial
// No recibe nada. Pide todo el historial al back y llena la copia en memoria.
// La llama cargarTodosLosDatos() (cargaDatos.ts) al iniciar sesión.
// Si el back falla, lanza el error para que cargaDatos muestre "Reintentar".
export async function cargarHistorial(): Promise<void> {
  const registros = await pedirMovimientos('/movimientos/');
  listaHistorial.splice(0, listaHistorial.length);
  for (const registro of registros) {
    listaHistorial.push(registro);
  }
  ordenarPorId();
}

// recargarHistorialDeRecurso
// Recibe: el id de un recurso. Vuelve a pedir SOLO sus registros
// (GET /api/movimientos/?recurso=id) y los cambia en la memoria.
// Se usa después de registrar un movimiento, para que la ficha muestre el
// registro nuevo con la fecha y el usuario que puso Django.
// Si falla, solo se avisa en la consola: el movimiento ya se guardó.
export async function recargarHistorialDeRecurso(recursoId: number): Promise<void> {
  let registros: CambioEstado[] = [];
  try {
    registros = await pedirMovimientos('/movimientos/?recurso=' + recursoId);
  } catch (error) {
    console.error('No se pudo actualizar el historial del recurso:', error);
    return;
  }
  // Se recorre de atrás hacia adelante para poder borrar con splice sin saltarse ninguno
  for (let i = listaHistorial.length - 1; i >= 0; i--) {
    if (listaHistorial[i].recursoId === recursoId) {
      listaHistorial.splice(i, 1);
    }
  }
  for (const registro of registros) {
    listaHistorial.push(registro);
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
