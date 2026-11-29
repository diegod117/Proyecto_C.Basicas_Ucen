// adaptadorIncidencia.ts
// Convierte una incidencia del JSON de Django (snake_case) al tipo Incidencia
// del front. Está aparte del servicio para que incidenciasService.ts no pase
// de 150 líneas y para poder probarla sola en D4 (no usa fetch).
// Cubre: HU-04, HU-10, EVA3 (D3, adaptadores del plan-eva3)

import type { Incidencia, IncidenciaApi } from '../types/Incidencia';
import { formatearFechaApi } from '../utils/fechas';

// convertirIncidencia
// Recibe: una incidencia como la manda Django.
// Devuelve: la misma incidencia con los nombres y formatos del front.
// Django manda '' o null cuando un dato opcional no existe; el front usa
// undefined (campos con "?") o '' (docente presente sin indicar).
export function convertirIncidencia(incidenciaApi: IncidenciaApi): Incidencia {
  const incidencia: Incidencia = {
    id: incidenciaApi.id,
    recursoId: incidenciaApi.recurso,
    recursoNombre: incidenciaApi.recurso_nombre,
    fecha: formatearFechaApi(incidenciaApi.fecha),
    docentePresente: '',
    descripcion: incidenciaApi.descripcion,
    hayPersonasAfectadas: incidenciaApi.hay_afectados,
    registradaPor: incidenciaApi.registrada_por_nombre,
    estado: incidenciaApi.estado,
  };
  if (incidenciaApi.unidad_numero !== '') {
    incidencia.unidad = incidenciaApi.unidad_numero;
  }
  if (incidenciaApi.docente_presente_nombre !== null) {
    incidencia.docentePresente = incidenciaApi.docente_presente_nombre;
  }
  if (incidenciaApi.detalle_afectados !== '') {
    incidencia.detalleAfectacion = incidenciaApi.detalle_afectados;
  }
  return incidencia;
}
