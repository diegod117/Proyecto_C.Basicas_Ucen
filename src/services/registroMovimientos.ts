// registroMovimientos.ts
// Lo común a todos los movimientos (cambio de estado, entrada y salida): mandarlos
// a POST /api/movimientos/ y, después, volver a pedir el recurso y su historial.
// Así las cantidades las calcula SIEMPRE Django y el front no queda desfasado.
// Lo usan movimientosService.ts y cambioEstadoService.ts.
// Cubre: EVA3, conexión front-back (J8), HU-02, HU-06, HU-14

import type { CuerpoMovimiento } from '../types/InventarioApi';
import { pedirApi } from './api';
import { obtenerRecursoPorId, recargarRecurso } from './recursosService';
import { recargarHistorialDeRecurso } from './historialService';

// registrarMovimientos
// Recibe: el id del recurso y uno o más movimientos para mandar al back.
// Devuelve: una Promise<boolean>: true si el back guardó TODOS.
// El back mueve UNA unidad por movimiento: si se marcan 3 unidades, son 3 POST,
// uno después del otro. Si uno falla, no se mandan los que faltan.
// Al final (haya fallado o no) se vuelven a pedir el recurso y su historial,
// para mostrar exactamente lo que quedó guardado en el back.
export async function registrarMovimientos(
  idRecurso: number,
  cuerpos: CuerpoMovimiento[],
): Promise<boolean> {
  let seGuardaronTodos = true;
  for (const cuerpo of cuerpos) {
    try {
      await pedirApi('/movimientos/', 'POST', cuerpo);
    } catch (error) {
      console.error('Error al registrar el movimiento:', error);
      seGuardaronTodos = false;
      break; // break sale del for: no se mandan los movimientos que faltan
    }
  }

  await actualizarRecursoEHistorial(idRecurso);
  return seGuardaronTodos;
}

// actualizarRecursoEHistorial
// Recibe: el id de un recurso. Vuelve a pedir al back el recurso y su historial.
// Si falla, solo se avisa en la consola: lo que se guardó, ya está guardado.
export async function actualizarRecursoEHistorial(idRecurso: number): Promise<void> {
  try {
    await recargarRecurso(idRecurso);
  } catch (error) {
    console.error('No se pudo actualizar el recurso:', error);
  }
  await recargarHistorialDeRecurso(idRecurso);
}

// buscarIdUnidad
// Recibe: el id del recurso y el número de serie de una unidad.
// Devuelve: el id de esa unidad en Django, o undefined si no se encuentra.
// El front trabaja con el número ("FLK-0001"); el back pide el id.
export function buscarIdUnidad(idRecurso: number, numero: string): number | undefined {
  const recurso = obtenerRecursoPorId(idRecurso);
  if (recurso === undefined || recurso.unidades === undefined) {
    return undefined;
  }
  for (const unidad of recurso.unidades) {
    if (unidad.numero === numero) {
      return unidad.id;
    }
  }
  return undefined;
}
