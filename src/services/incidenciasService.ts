// incidenciasService.ts
// Servicio que centraliza el acceso a las incidencias. Desde la EVA3 (D3)
// las lee y las guarda en la API de Django (/api/incidencias/) con pedirApi.
// Las páginas y componentes SIEMPRE usan este servicio; nunca llaman a la API directo.
// Cubre: HU-04 (registrar incidencia), HU-10 (historial con estado), RF-05, CA-12.4

import type {
  Incidencia,
  EstadoIncidencia,
  IncidenciaApi,
  DatosNuevaIncidencia,
  OpcionDocente,
  UnidadesDeRecursoApi,
} from '../types/Incidencia';
import { pedirApi, pedirTodasLasPaginas, ErrorApi } from './api';
import { convertirIncidencia } from './adaptadorIncidencia';

// Copia en memoria de las incidencias. Se llena con cargarIncidencias() al iniciar sesión.
let incidencias: Incidencia[] = [];

// obtenerIncidencias
// Devuelve una copia ([...]) de la lista, para que nadie la modifique desde afuera.
function obtenerIncidencias(): Incidencia[] {
  return [...incidencias];
}

// obtenerIncidenciaPorId
// Recibe el id de una incidencia. Devuelve la incidencia, o undefined si no existe.
function obtenerIncidenciaPorId(id: number): Incidencia | undefined {
  for (const incidencia of incidencias) {
    if (incidencia.id === id) {
      return incidencia;
    }
  }
  return undefined;
}

// cargarIncidencias
// Pide TODAS las páginas de /api/incidencias/ y reemplaza la lista en memoria.
// El docente recibe 403 (no ve incidencias, RNF-03): no es un error, la lista queda vacía.
// Cualquier otro error se lanza para que cargaDatos muestre "Reintentar".
export async function cargarIncidencias(): Promise<void> {
  try {
    const lista = await pedirTodasLasPaginas('/incidencias/');
    const nuevas: Incidencia[] = [];
    for (const elemento of lista) {
      nuevas.push(convertirIncidencia(elemento as IncidenciaApi));
    }
    incidencias = nuevas;
  } catch (error) {
    if (error instanceof ErrorApi && error.estado === 403) {
      incidencias = [];
      return;
    }
    throw error;
  }
}

// buscarIdUnidad
// Recibe: el id del recurso y el número de serie de la unidad.
// Devuelve: el id de esa unidad en Django. El front guarda solo el número,
// pero el back pide el id. GET /api/recursos/{id}/ trae sus unidades con id.
async function buscarIdUnidad(recursoId: number, numero: string): Promise<number> {
  const recurso = (await pedirApi('/recursos/' + recursoId + '/')) as UnidadesDeRecursoApi;
  for (const unidad of recurso.unidades) {
    if (unidad.numero === numero) {
      return unidad.id;
    }
  }
  throw new Error('No se encontró la unidad ' + numero + ' en el recurso elegido.');
}

// agregarIncidencia
// Recibe los datos del formulario. Devuelve la incidencia guardada por Django.
// La fecha, el estado "pendiente" y quién la registra los pone el back (HU-10).
// Si el back responde con error (ej: 400), lanza un ErrorApi con su mensaje.
async function agregarIncidencia(datos: DatosNuevaIncidencia): Promise<Incidencia> {
  let idUnidad: number | null = null;
  if (datos.unidad !== undefined) {
    idUnidad = await buscarIdUnidad(datos.recursoId, datos.unidad);
  }
  let detalle = '';
  if (datos.detalleAfectacion !== undefined) {
    detalle = datos.detalleAfectacion;
  }

  const respuesta = await pedirApi('/incidencias/', 'POST', {
    recurso: datos.recursoId,
    unidad: idUnidad,
    docente_presente: datos.docentePresenteId,
    descripcion: datos.descripcion,
    hay_afectados: datos.hayPersonasAfectadas,
    detalle_afectados: detalle,
  });

  const nueva = convertirIncidencia(respuesta as IncidenciaApi);
  // unshift la agrega al PRINCIPIO: el back ordena de la más nueva a la más antigua
  incidencias.unshift(nueva);
  return nueva;
}

// cambiarEstadoIncidencia
// Recibe el id de una incidencia y su nuevo estado. Devuelve true si Django lo guardó.
// El back solo deja avanzar (pendiente -> en_revision -> resuelta) y responde
// 400 si se intenta retroceder o saltar un paso (HU-10).
async function cambiarEstadoIncidencia(id: number, nuevoEstado: EstadoIncidencia): Promise<boolean> {
  let respuesta: unknown;
  try {
    respuesta = await pedirApi('/incidencias/' + id + '/', 'PATCH', { estado: nuevoEstado });
  } catch (error) {
    console.error('Error al cambiar el estado de la incidencia:', error);
    return false;
  }

  // Reemplazamos la incidencia en memoria por la que devolvió el back
  for (let i = 0; i < incidencias.length; i++) {
    if (incidencias[i].id === id) {
      incidencias[i] = convertirIncidencia(respuesta as IncidenciaApi);
    }
  }
  return true;
}

// cargarDocentes
// Devuelve los docentes activos para la lista "Docente presente" (HU-04).
// Solo el encargado ve el formulario, y es el único que puede pedir /api/usuarios/.
export async function cargarDocentes(): Promise<OpcionDocente[]> {
  const lista = await pedirTodasLasPaginas('/usuarios/?perfil__rol=docente&is_active=true');
  const docentes: OpcionDocente[] = [];
  for (const elemento of lista) {
    const usuario = elemento as OpcionDocente;
    docentes.push({ id: usuario.id, nombre: usuario.nombre });
  }
  return docentes;
}

export { obtenerIncidencias, obtenerIncidenciaPorId, agregarIncidencia, cambiarEstadoIncidencia };
