// recursosService.ts
// Servicio de recursos: es el ÚNICO lugar desde donde las páginas
// obtienen los recursos del inventario.
// Desde la EVA3 los recursos vienen del back (Django, /api/recursos/) con
// pedirApi. Las cantidades por estado las calcula el back: el front solo
// las muestra y, después de cada cambio, vuelve a pedir el recurso.
// Cubre: HU-01, RF-02 (consultar el inventario), agregar recursos nuevos
//        (HU-11, HU-12 y HU-13), HU-16 (memoria para la carga desde Excel),
//        EVA3 J8 (conexión con el back)

// ¿Para qué sirve un "servicio"?
// Las páginas no deberían saber DE DÓNDE vienen los datos. Antes venían de
// Firestore y ahora de Django, pero las páginas no se enteran: siguen
// pidiéndolos con obtenerRecursos(), igual que antes.

import type { Recurso, DatosNuevoRecurso } from '../types/Recurso';
import { pedirApi, pedirTodasLasPaginas } from './api';
import { convertirRecurso, armarCuerpoRecurso } from './adaptadorRecurso';
import { armarRecurso } from '../utils/nuevoRecurso';

// La lista de recursos que usa toda la aplicación: una COPIA EN MEMORIA de
// lo que hay en el back. Parte vacía y se llena con cargarRecursos() al
// iniciar sesión. Las páginas leen esta copia, así no esperan a internet.
const listaRecursos: Recurso[] = [];

// cargarRecursos
// No recibe nada. Pide TODOS los recursos al back (todas las páginas de 9)
// y llena la copia en memoria. La llama cargarTodosLosDatos() al iniciar
// sesión, DESPUÉS de cargar la configuración (el adaptador la necesita).
// Si el back falla, lanza el ErrorApi y cargaDatos.ts muestra el aviso.
export async function cargarRecursos(): Promise<void> {
  const recursos = await pedirTodasLasPaginas('/recursos/');

  // splice(0, largo) vacía la lista sin crear otra: todos siguen usando la misma
  listaRecursos.splice(0, listaRecursos.length);
  for (const recurso of recursos) {
    listaRecursos.push(convertirRecurso(recurso));
  }

  // El back los manda ordenados por nombre; el front siempre los mostró por id.
  // sort recibe una función que compara dos recursos: negativo = "a" va primero.
  listaRecursos.sort(function (a, b) {
    return a.id - b.id;
  });
}

// obtenerRecursos
// Recibe: nada. Devuelve: la lista completa de recursos del inventario.
export function obtenerRecursos(): Recurso[] {
  return listaRecursos;
}

// obtenerRecursoPorId
// Recibe: el id del recurso que se quiere buscar (ej: 6).
// Devuelve: el recurso con ese id, o "undefined" si no existe.
// "Recurso | undefined" obliga a revisar con un if si existe antes de usarlo.
export function obtenerRecursoPorId(id: number): Recurso | undefined {
  for (const recurso of listaRecursos) {
    if (recurso.id === id) {
      return recurso;
    }
  }
  return undefined;
}

// volverAPedirRecurso
// Recibe: el id de un recurso que acaba de cambiar en el back.
// Devuelve: una promesa sin valor. Pide el recurso otra vez (GET
// /recursos/id/) para tener las cantidades y unidades que calculó Django.
// No reemplaza el objeto de la lista: COPIA los campos nuevos encima del
// que ya existe (Object.assign). Así los formularios que todavía tienen ese
// objeto en sus props ven los datos nuevos. Si no estaba, lo agrega.
// Si falla, solo avisa en la consola: el cambio ya quedó guardado en el back.
export async function volverAPedirRecurso(id: number): Promise<void> {
  let recursoNuevo: Recurso;
  try {
    recursoNuevo = convertirRecurso(await pedirApi('/recursos/' + id + '/'));
  } catch (error) {
    console.error('No se pudo volver a pedir el recurso:', error);
    return;
  }

  const recursoEnMemoria = obtenerRecursoPorId(id);
  if (recursoEnMemoria === undefined) {
    listaRecursos.push(recursoNuevo);
  } else {
    Object.assign(recursoEnMemoria, recursoNuevo);
  }
}

// obtenerSiguienteIdRecurso / agregarRecursoEnMemoria
// Las usa la carga desde Excel (importacionService), que todavía guarda en
// Firestore. Se quitan o cambian en J9, cuando use /api/recursos/importar/.
export function obtenerSiguienteIdRecurso(): number {
  let mayorId = 0;
  for (const recurso of listaRecursos) {
    if (recurso.id > mayorId) {
      mayorId = recurso.id;
    }
  }
  return mayorId + 1;
}

export function agregarRecursoEnMemoria(recurso: Recurso): void {
  listaRecursos.push(recurso);
}

// agregarRecurso
// Recibe: los datos del formulario "Agregar recurso" (ya validados con
//         validarNuevoRecurso).
// Devuelve: una Promise con el recurso creado, o null si no se pudo guardar.
// Pasos:
//   1. POST /recursos/ con los datos (el back arma el código de ubicación).
//   2. Si es un equipo o instrumento, un POST /unidades/ por cada n° de serie.
//   3. GET del recurso para tenerlo con sus cantidades calculadas.
// Si falla una unidad, se borra el recurso recién creado (DELETE): así no
// queda un recurso a medias, con menos unidades de las que se pidieron.
// El usuario que lo agregó no se envía: Django lo sabe por el token.
export async function agregarRecurso(datos: DatosNuevoRecurso): Promise<Recurso | null> {
  // armarRecurso arma el recurso con las mismas reglas de antes (unidades,
  // stock mínimo, textos opcionales). El id 0 no se usa: lo pone el back.
  const recursoArmado = armarRecurso(datos, 0);
  const cuerpo = armarCuerpoRecurso(recursoArmado);
  if (cuerpo === null) {
    console.error('Error al agregar el recurso: la categoría o la sala no existen.');
    return null;
  }

  let idNuevo: number;
  try {
    const respuesta = await pedirApi('/recursos/', 'POST', cuerpo);
    idNuevo = convertirRecurso(respuesta).id;
  } catch (error) {
    console.error('Error al agregar el recurso:', error);
    return null;
  }

  if (recursoArmado.unidades !== undefined) {
    for (const unidad of recursoArmado.unidades) {
      try {
        await pedirApi('/unidades/', 'POST', { recurso: idNuevo, numero: unidad.numero, estado: 'disponible' });
      } catch (error) {
        console.error('Error al agregar la unidad ' + unidad.numero + ':', error);
        await borrarRecursoAMedias(idNuevo);
        return null;
      }
    }
  }

  await volverAPedirRecurso(idNuevo);
  const recursoNuevo = obtenerRecursoPorId(idNuevo);
  if (recursoNuevo === undefined) {
    return null; // se guardó, pero no se pudo volver a pedir (ver la consola)
  }
  return recursoNuevo;
}

// borrarRecursoAMedias
// Recibe: el id de un recurso que quedó sin todas sus unidades.
// Lo borra en el back (sus unidades se borran solas, en cascada).
async function borrarRecursoAMedias(id: number): Promise<void> {
  try {
    await pedirApi('/recursos/' + id + '/', 'DELETE');
  } catch (error) {
    console.error('No se pudo borrar el recurso incompleto ' + id + ':', error);
  }
}
