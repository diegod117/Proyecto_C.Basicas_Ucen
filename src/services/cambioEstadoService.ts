// cambioEstadoService.ts
// Servicio para cambiar el estado de las unidades de un recurso (HU-02).
// Antes estaba en recursosService.ts y guardaba en Firestore; desde la EVA3 (J8)
// manda cada cambio a POST /api/movimientos/ (tipo "cambio_estado"): Django
// revisa las reglas, cambia el estado y deja el registro del historial (HU-06).
// Quién hizo el cambio no se envía: Django lo sabe por el token.
// Cubre: HU-02, RF-01 (cambiar estados), CA-02.2 (por unidad), HU-06

import type { EstadoRecurso } from '../types/Recurso';
import type { CuerpoMovimiento } from '../types/InventarioApi';
import { obtenerRecursoPorId } from './recursosService';
import { registrarMovimientos, buscarIdUnidad } from './registroMovimientos';

// cambiarEstadoRecurso
// Recibe: el id del recurso, el estado de origen, el estado nuevo, cuántas
//         unidades se mueven y el motivo del cambio.
// Devuelve: una Promise<boolean>: true si se guardó, false si no.
// Es para recursos SIN número de serie (insumos, reactivos...). Ejemplo: mover
// 3 guantes de 'disponible' a 'danado'. El total no cambia.
// El formulario ya valida los datos, pero se revisa lo más importante antes de
// llamar al back (que igual lo vuelve a revisar y respondería 400).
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

  return registrarMovimientos(idRecurso, [{
    tipo: 'cambio_estado',
    recurso: idRecurso,
    estado_anterior: estadoOrigen,
    estado_nuevo: estadoNuevo,
    cantidad: cantidad,
    motivo: motivo.trim(),
  }]);
}

// cambiarEstadoUnidades
// Recibe: el id del recurso, los números de serie de las unidades que cambian,
//         el estado nuevo y el motivo.
// Devuelve: una Promise<boolean>: true si se guardaron todas, false si no.
// Es la versión para equipos e instrumentos (CA-02.2): el back cambia UNA
// unidad por movimiento, así que se manda uno por cada número marcado y cada
// unidad queda con su propio registro en el historial (con su número de serie).
export async function cambiarEstadoUnidades(
  idRecurso: number,
  numerosUnidades: string[],
  estadoNuevo: EstadoRecurso,
  motivo: string,
): Promise<boolean> {
  if (numerosUnidades.length < 1) {
    return false; // no se marcó ninguna unidad
  }

  const cuerpos: CuerpoMovimiento[] = [];
  for (const numero of numerosUnidades) {
    const idUnidad = buscarIdUnidad(idRecurso, numero);
    if (idUnidad === undefined) {
      return false; // ese número no existe en este recurso
    }
    cuerpos.push({
      tipo: 'cambio_estado',
      recurso: idRecurso,
      unidad: idUnidad,
      estado_nuevo: estadoNuevo,
      motivo: motivo.trim(),
    });
  }
  return registrarMovimientos(idRecurso, cuerpos);
}
