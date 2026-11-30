// adaptadorMovimiento.ts
// Convierte un movimiento del historial que manda Django (GET /api/movimientos/)
// al registro CambioEstado que ya usaba el front (tabla del historial, HU-06).
// No usa fetch, por eso se puede probar solo (adaptadorInventario.test.ts).
// Cubre: EVA3, conexión front-back (J8), HU-06, HU-14, RF-13

import type { CambioEstado, TipoEntrada, TipoSalida } from '../types/CambioEstado';
import type { MovimientoApi } from '../types/InventarioApi';
import { formatearFechaApi } from '../utils/fechas';

// textoOpcional
// Django manda '' cuando un texto no aplica; el front usa undefined (campos con "?").
function textoOpcional(texto: string): string | undefined {
  if (texto === '') {
    return undefined;
  }
  return texto;
}

// convertirMovimiento
// Recibe: un movimiento de Django. Devuelve: el registro del historial del front.
// Cuando un estado no aplica (entrada o cambio de ubicación), Django manda '';
// el front siempre guardó 'disponible' en ese caso, así que se hace lo mismo.
export function convertirMovimiento(movimientoApi: MovimientoApi): CambioEstado {
  let estadoAnterior = movimientoApi.estado_anterior;
  if (estadoAnterior === '') {
    estadoAnterior = 'disponible';
  }
  let estadoNuevo = movimientoApi.estado_nuevo;
  if (estadoNuevo === '') {
    estadoNuevo = 'disponible';
  }

  const registro: CambioEstado = {
    id: movimientoApi.id,
    tipo: movimientoApi.tipo,
    recursoId: movimientoApi.recurso,
    fecha: formatearFechaApi(movimientoApi.fecha),
    estadoAnterior: estadoAnterior,
    estadoNuevo: estadoNuevo,
    cantidad: movimientoApi.cantidad,
    motivo: movimientoApi.motivo,
    usuario: movimientoApi.usuario_nombre,
    valorAnterior: textoOpcional(movimientoApi.valor_anterior),
    valorNuevo: textoOpcional(movimientoApi.valor_nuevo),
    unidad: textoOpcional(movimientoApi.unidad_numero),
  };
  if (movimientoApi.subtipo !== '') {
    // "as" porque Django manda un texto; sabemos que es uno de los subtipos
    registro.subtipo = movimientoApi.subtipo as TipoEntrada | TipoSalida;
  }
  if (movimientoApi.fecha_movimiento !== null) {
    registro.fechaMovimiento = movimientoApi.fecha_movimiento;
  }
  return registro;
}
