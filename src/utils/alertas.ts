// alertas.ts
// Funciones de ayuda para mostrar las alertas del sistema.
// Desde la EVA3 (D3) las alertas ya no se calculan aquí: las calcula Django
// (incidencias/alertas.py en el back) y las trae services/alertasService.ts.
// Por eso se quitó generarAlertas() y solo queda el texto de cada tipo.
// Cubre: HU-05 (panel de alertas), HU-09, RF-04

import type { TipoAlerta } from '../types/Alerta';

// ------------------------------------------------------------------
// textoTipoAlerta
// ------------------------------------------------------------------
// Recibe: un tipo de alerta ('mantencion', 'reparacion' o 'reposicion').
// Devuelve: el texto en español con mayúscula inicial para mostrar en pantalla.
// Sigue el mismo patrón que textoEstado() y textoCategoria() en inventario.ts.
export function textoTipoAlerta(tipo: TipoAlerta): string {
  if (tipo === 'mantencion') {
    return 'Mantención';
  } else if (tipo === 'reparacion') {
    return 'Reparación';
  } else {
    return 'Reposición';
  }
}
