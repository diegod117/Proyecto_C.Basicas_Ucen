// Incidencia.ts
// Define cómo es una incidencia o accidente ocurrido en el laboratorio.
// Reemplaza la "hoja de incidencia" en papel que se usa hoy.
// Cubre: RF-05, HU-04 (formulario de incidencia), HU-10 (historial con estado inicial)

// ------------------------------------------------------------------
// Estado de la incidencia (HU-10)
// ------------------------------------------------------------------
// Toda incidencia nace como "pendiente" (lo pide HU-10).
// Luego el encargado la revisa y finalmente la marca como resuelta.
// Orden esperado: pendiente -> en_revision -> resuelta
export type EstadoIncidencia = 'pendiente' | 'en_revision' | 'resuelta';

// ------------------------------------------------------------------
// Incidencia (RF-05)
// ------------------------------------------------------------------
// Los campos son los mismos que pide RF-05: fecha, docente presente,
// descripción, ítem afectado y afectación a usuarios.
// HU-10 agrega: usuario que la registra y estado.
export interface Incidencia {
  id: number;

  // El ítem afectado: su id en Django y su nombre. El nombre lo manda el back
  // (recurso_nombre), así la tabla no tiene que buscar el recurso (EVA3, D3).
  recursoId: number;
  recursoNombre: string;

  // Número de serie o de inventario de la unidad afectada, si el recurso tiene
  // unidades y el encargado la indicó (HU-12, CA-12.4). Es opcional ("?").
  unidad?: string;

  // Fecha y hora en que se registró. HU-10 pide que se ponga sola
  // (automática), así que el usuario no la escribe en el formulario.
  fecha: string; // ej: "2026-10-01 11:20"

  docentePresente: string; // docente que estaba en la clase cuando ocurrió
  descripcion: string; // qué pasó

  // Afectación a usuarios: primero un sí/no (boolean = true o false)
  // y, solo si hubo personas afectadas, un detalle. Por eso el "?" (opcional).
  hayPersonasAfectadas: boolean;
  detalleAfectacion?: string;

  registradaPor: string; // nombre del encargado que la registró (HU-10)
  estado: EstadoIncidencia; // usa el tipo de arriba
}

// ------------------------------------------------------------------
// DatosNuevaIncidencia (EVA3, D3)
// ------------------------------------------------------------------
// Lo que el formulario le entrega al servicio para registrar una incidencia.
// No lleva id, fecha, estado ni quién la registra: esos los pone Django.
export interface DatosNuevaIncidencia {
  recursoId: number;
  unidad?: string; // número de serie de la unidad, si se indicó (HU-12)
  docentePresenteId: number; // id del usuario docente en Django
  descripcion: string;
  hayPersonasAfectadas: boolean;
  detalleAfectacion?: string;
}

// ------------------------------------------------------------------
// OpcionDocente (EVA3, D3)
// ------------------------------------------------------------------
// Un docente de la lista "Docente presente" del formulario.
export interface OpcionDocente {
  id: number;
  nombre: string;
}

// ------------------------------------------------------------------
// IncidenciaApi (EVA3, D3)
// ------------------------------------------------------------------
// Así llega una incidencia desde GET/POST/PATCH /api/incidencias/.
// Los nombres van en snake_case porque así los escribe Django; el
// servicio la convierte al tipo Incidencia de arriba.
export interface IncidenciaApi {
  id: number;
  recurso: number;
  recurso_nombre: string;
  unidad_numero: string; // '' si no se indicó unidad
  descripcion: string;
  docente_presente_nombre: string | null; // null si no se indicó docente
  hay_afectados: boolean;
  detalle_afectados: string;
  estado: EstadoIncidencia;
  fecha: string; // ej: "2026-10-01T11:25:00-03:00"
  registrada_por_nombre: string;
}

// ------------------------------------------------------------------
// UnidadesDeRecursoApi (EVA3, D3)
// ------------------------------------------------------------------
// Lo único que el servicio usa de GET /api/recursos/{id}/: sus unidades con
// su id de Django. Sirve para mandar el id de la unidad al registrar.
export interface UnidadesDeRecursoApi {
  unidades: { id: number; numero: string }[];
}
