// recursosService.ts
// Servicio de recursos: es el ÚNICO lugar desde donde las páginas
// obtienen los recursos del inventario.
// Cubre: HU-01, RF-02 (consultar el inventario),
//        RNF-06 (desde la EVA3 los recursos se leen y se guardan en la API de Django, J8),
//        agregar recursos nuevos desde la página de inventario,
//        HU-16 (la carga desde Excel recarga la lista al terminar),
//        editar los datos de un recurso (botón "Editar", EVA3)
// Los cambios de estado, entradas y salidas están en cambioEstadoService.ts y
// movimientosService.ts: este archivo solo carga, entrega y agrega recursos.

// ¿Para qué sirve un "servicio"?
// Las páginas no deberían saber DE DÓNDE vienen los datos.
// Los datos vienen de la API de Django (/api/recursos/), pero las páginas
// no lo saben: siguen pidiéndolos con obtenerRecursos(), igual que antes.
// El JSON del back se pasa al tipo Recurso con adaptadorInventario.ts.
// Además, como todas las páginas leen de aquí, todas ven los mismos datos:
// si alguien cambia el estado de un recurso, todos ven el cambio.

import type { Recurso, DatosNuevoRecurso } from '../types/Recurso';
import type { DatosEdicionRecurso } from '../utils/editarRecurso';
import type { RecursoApi } from '../types/InventarioApi';
import { armarRecurso } from '../utils/nuevoRecurso';
import { pedirApi, pedirTodasLasPaginas } from './api';
import { convertirRecurso, armarRecursoParaApi } from './adaptadorInventario';
import { obtenerCategorias, obtenerCategoriaPorClave, buscarIdSala } from './configuracionService';

// La lista de recursos que usa toda la aplicación: es una COPIA EN MEMORIA
// de lo que hay en el back. Parte vacía y se llena con cargarRecursos() al
// iniciar sesión. Las páginas leen esta copia, así no esperan a internet cada vez.
const listaRecursos: Recurso[] = [];

// ordenarPorId
// Ordena la lista por id, como siempre se mostró el listado.
// sort recibe una función que compara dos recursos: si da negativo, "a" va primero.
function ordenarPorId(): void {
  listaRecursos.sort(function (a, b) {
    return a.id - b.id;
  });
}

// cargarRecursos
// No recibe nada. Pide TODAS las páginas de /api/recursos/ y llena la copia
// en memoria. La llama cargarTodosLosDatos() (cargaDatos.ts) al iniciar sesión,
// DESPUÉS de cargarConfiguracion (el adaptador necesita las categorías).
// Si el back falla, lanza el error para que cargaDatos muestre "Reintentar".
export async function cargarRecursos(): Promise<void> {
  const lista = await pedirTodasLasPaginas('/recursos/');
  // splice(0, largo) vacía la lista sin crear otra, así todos siguen usando la misma
  listaRecursos.splice(0, listaRecursos.length);
  for (const elemento of lista) {
    listaRecursos.push(convertirRecurso(elemento as RecursoApi, obtenerCategorias()));
  }
  ordenarPorId();
}

// recargarRecurso
// Recibe: el id de un recurso. Vuelve a pedirlo al back (GET /api/recursos/{id}/)
// y lo reemplaza en la memoria (o lo agrega, si es nuevo).
// Se usa después de guardar algo: las cantidades y las unidades las calcula
// Django, así que el front no las calcula, las vuelve a pedir (plan-eva3).
export async function recargarRecurso(id: number): Promise<void> {
  const respuesta = await pedirApi('/recursos/' + id + '/');
  const recurso = convertirRecurso(respuesta as RecursoApi, obtenerCategorias());
  for (let i = 0; i < listaRecursos.length; i++) {
    if (listaRecursos[i].id === id) {
      listaRecursos[i] = recurso;
      return;
    }
  }
  listaRecursos.push(recurso);
  ordenarPorId();
}

// obtenerRecursos
// Recibe: nada.
// Devuelve: la lista completa de recursos del inventario.
export function obtenerRecursos(): Recurso[] {
  return listaRecursos;
}

// obtenerRecursoPorId
// Recibe: el id del recurso que se quiere buscar (ej: 6).
// Devuelve: el recurso con ese id, o "undefined" si no existe.
//
// "Recurso | undefined" significa que la función puede devolver
// un Recurso O nada (undefined). Así TypeScript nos obliga a revisar
// con un if si el recurso existe antes de usarlo, y evitamos errores.
export function obtenerRecursoPorId(id: number): Recurso | undefined {
  // Recorremos la lista uno por uno hasta encontrar el id buscado
  for (const recurso of listaRecursos) {
    if (recurso.id === id) {
      return recurso; // lo encontramos: lo devolvemos y la función termina
    }
  }

  // Si el for terminó sin encontrarlo, el recurso no existe
  return undefined;
}

// agregarRecurso
// Recibe: los datos del formulario "Agregar recurso" (ya validados con validarNuevoRecurso).
// Devuelve: una Promise con el recurso creado, o null si el back no lo guardó.
// Se manda como una tanda de 1 a POST /api/recursos/importar/: así el recurso y
// sus unidades (n° de serie) se guardan JUNTOS en el back, o no se guarda nada.
// Quién lo agregó no se envía: Django lo sabe por el token.
export async function agregarRecurso(datos: DatosNuevoRecurso): Promise<Recurso | null> {
  // armarRecurso (utils/nuevoRecurso.ts) arma el recurso como siempre; el id
  // lo pone Django, por eso aquí va un 0 que no se usa.
  const recursoArmado = armarRecurso(datos, 0);

  // El back pide ids: los buscamos con la clave de la categoría y el código de la sala
  const categoria = obtenerCategoriaPorClave(recursoArmado.categoria);
  const idSala = buscarIdSala(recursoArmado.ubicacion.torre + recursoArmado.ubicacion.sala);
  if (categoria === undefined || categoria.id === undefined || idSala === undefined) {
    console.error('No se encontró la categoría o la sala del recurso nuevo.');
    return null;
  }

  try {
    const respuesta = await pedirApi('/recursos/importar/', 'POST', {
      recursos: [armarRecursoParaApi(recursoArmado, categoria.id, idSala)],
    });
    // "ids" trae el id que Django le dio al recurso nuevo
    const idNuevo = (respuesta as { ids: number[] }).ids[0];
    await recargarRecurso(idNuevo);
    const recursoNuevo = obtenerRecursoPorId(idNuevo);
    if (recursoNuevo === undefined) {
      return null;
    }
    return recursoNuevo;
  } catch (error) {
    console.error('Error al agregar el recurso:', error);
    return null;
  }
}

// editarRecurso
// Recibe: el id del recurso y los datos del formulario "Editar" (ya validados).
// Devuelve: una Promise<boolean>: true si el back guardó los cambios.
// Se manda PATCH /api/recursos/{id}/ solo con los datos descriptivos: las
// cantidades no van aquí, se corrigen con un ajuste (movimientosService) para
// que queden en el historial. Los textos vacíos van como '' y el stock y la
// fecha sin valor, como null (así los borra el back).
export async function editarRecurso(id: number, datos: DatosEdicionRecurso): Promise<boolean> {
  const categoria = obtenerCategoriaPorClave(datos.categoria);
  if (categoria === undefined || categoria.id === undefined) {
    console.error('No se encontró la categoría elegida.');
    return false;
  }

  let stockMinimo: number | null = null;
  if (datos.stockMinimoTexto.trim() !== '') {
    stockMinimo = Number(datos.stockMinimoTexto);
  }
  let fecha: string | null = null;
  if (datos.fechaAdquisicion !== '') {
    fecha = datos.fechaAdquisicion;
  }

  try {
    await pedirApi('/recursos/' + id + '/', 'PATCH', {
      nombre: datos.nombre.trim(),
      categoria: categoria.id,
      marca: datos.marca.trim(),
      proveedor: datos.proveedor.trim(),
      numero_serie: datos.numeroSerie.trim(),
      observacion: datos.observacion.trim(),
      stock_minimo: stockMinimo,
      fecha_adquisicion: fecha,
    });
  } catch (error) {
    console.error('Error al editar el recurso:', error);
    return false;
  }

  // Volvemos a pedir el recurso: así se ve exactamente lo que guardó Django
  await recargarRecurso(id);
  return true;
}
