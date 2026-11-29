// cambioEstadoService.ts
// Servicio para cambiar el estado de un recurso: de una cantidad (insumos,
// reactivos...) o de unidades con número de serie (equipos e instrumentos).
// Cada cambio se envía al back como un movimiento de tipo "cambio_estado"
// (POST /api/movimientos/): Django mueve las cantidades o cambia la unidad
// y deja el registro en el historial con el usuario del token.
// Antes estas funciones estaban en recursosService.ts; se separaron en la
// EVA3 para que ese archivo no creciera tanto.
// Cubre: HU-02, RF-01 (CA-02.2 y CA-02.4), HU-06 (queda en el historial),
//        EVA3 J8 (conexión con el back)

import type { EstadoRecurso } from '../types/Recurso';
import { obtenerRecursoPorId } from './recursosService';
import { guardarMovimientos, buscarIdsUnidades } from './movimientosService';
import type { CuerpoMovimiento } from './movimientosService';

// cambiarEstadoRecurso
// Recibe: el id del recurso, el estado de origen, el estado nuevo,
//         cuántas unidades se mueven de uno a otro y el motivo del cambio.
// Devuelve: una Promise<boolean>: true si se guardó, false si no.
// Ejemplo: mover 1 multímetro de 'disponible' a 'danado' deja
//          disponible: 12 -> 11 y danado: 1 -> 2 (lo calcula el back).
// El formulario ya valida los datos, pero aquí se vuelve a revisar lo más
// importante para no enviar al back algo que de seguro va a rechazar.
export async function cambiarEstadoRecurso(
  idRecurso: number,
  estadoOrigen: EstadoRecurso,
  estadoNuevo: EstadoRecurso,
  cantidad: number,
  motivo: string,
): Promise<boolean> {
  const recurso = obtenerRecursoPorId(idRecurso);
  if (recurso === undefined) {
    return false;
  }
  if (cantidad < 1 || cantidad > recurso.cantidades[estadoOrigen]) {
    return false; // cantidad inválida o no hay suficientes unidades
  }

  const cuerpo: CuerpoMovimiento = {
    tipo: 'cambio_estado',
    recurso: idRecurso,
    estado_anterior: estadoOrigen,
    estado_nuevo: estadoNuevo,
    cantidad: cantidad,
    motivo: motivo.trim(),
  };
  return guardarMovimientos(idRecurso, [cuerpo]);
}

// cambiarEstadoUnidades
// Recibe: el id del recurso, los números de serie de las unidades que
//         cambian, el estado nuevo y el motivo.
// Devuelve: una Promise<boolean>: true si se guardaron todas, false si no.
// Es la versión de cambiarEstadoRecurso para equipos e instrumentos (HU-02,
// CA-02.2): se envía un movimiento por cada unidad, con el id de la unidad.
// Antes de enviar nada se revisa que todos los números existan y que
// ninguno ya esté en el estado nuevo.
export async function cambiarEstadoUnidades(
  idRecurso: number,
  numerosUnidades: string[],
  estadoNuevo: EstadoRecurso,
  motivo: string,
): Promise<boolean> {
  const recurso = obtenerRecursoPorId(idRecurso);
  if (recurso === undefined || recurso.unidades === undefined) {
    return false; // no existe, o no tiene unidades registradas
  }

  for (const unidad of recurso.unidades) {
    if (numerosUnidades.includes(unidad.numero) && unidad.estado === estadoNuevo) {
      return false; // ya estaba en ese estado: el formulario no debería permitirlo
    }
  }

  const idsUnidades = buscarIdsUnidades(recurso, numerosUnidades);
  if (idsUnidades === null) {
    return false; // no se marcó ninguna, o algún número no es de este recurso
  }

  const cuerpos: CuerpoMovimiento[] = [];
  for (const idUnidad of idsUnidades) {
    cuerpos.push({
      tipo: 'cambio_estado',
      recurso: idRecurso,
      unidad: idUnidad,
      estado_nuevo: estadoNuevo,
      motivo: motivo.trim(),
    });
  }
  return guardarMovimientos(idRecurso, cuerpos);
}
