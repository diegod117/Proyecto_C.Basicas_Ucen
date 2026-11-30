// configuracionService.ts
// Servicio de la configuración del sistema: categorías de recursos, torres
// y salas. Desde la EVA3 (J8) los lee y los guarda en la API de Django
// (/api/categorias/, /api/torres/ y /api/salas/) con pedirApi.
// Igual que antes, guarda una COPIA EN MEMORIA que se llena al iniciar sesión
// (cargarConfiguracion): las páginas leen la copia (obtener...) y agregan con agregar...
// No hay funciones para borrar: un recurso o una reserva podría estar usando
// esa categoría o sala (el back tampoco lo deja: responde 400).
// Cubre: RF-08, RF-10, RNF-05 (agregar categorías, torres y salas sin programar)

import { pedirApi, pedirTodasLasPaginas } from './api';
import { convertirCategoria, convertirTorre, convertirSala } from './adaptadorConfiguracion';
import type { Categoria, Torre, Sala } from '../types/Configuracion';
import type { CategoriaApi, TorreApi, SalaApi } from '../types/InventarioApi';

// Copias en memoria (parten vacías)
const listaCategorias: Categoria[] = [];
const listaTorres: Torre[] = [];
const listaSalas: Sala[] = [];

// cargarConfiguracion
// No recibe nada. Pide las 3 listas al back y llena las copias en memoria.
// La llama cargarTodosLosDatos() al iniciar sesión. Si el back falla, lanza
// el error para que cargaDatos muestre "Reintentar".
// Los datos de prueba ya no se suben desde el front: los carga el back con loaddata.
export async function cargarConfiguracion(): Promise<void> {
  const categorias = await pedirTodasLasPaginas('/categorias/');
  const torres = await pedirTodasLasPaginas('/torres/');
  const salas = await pedirTodasLasPaginas('/salas/');

  // splice(0, largo) vacía la lista sin crear otra: quien ya la tenía ve los datos nuevos
  listaCategorias.splice(0, listaCategorias.length);
  for (const elemento of categorias) {
    listaCategorias.push(convertirCategoria(elemento as CategoriaApi));
  }
  listaTorres.splice(0, listaTorres.length);
  for (const elemento of torres) {
    listaTorres.push(convertirTorre(elemento as TorreApi));
  }
  listaSalas.splice(0, listaSalas.length);
  for (const elemento of salas) {
    listaSalas.push(convertirSala(elemento as SalaApi));
  }

  ordenarListas();
}

// ordenarListas
// Ordena las 3 listas para mostrarlas siempre igual: categorías por nombre,
// torres por letra y salas por código. localeCompare compara como un diccionario.
function ordenarListas(): void {
  listaCategorias.sort(function (a, b) {
    return a.nombre.localeCompare(b.nombre);
  });
  listaTorres.sort(function (a, b) {
    return a.letra.localeCompare(b.letra);
  });
  listaSalas.sort(function (a, b) {
    return a.codigo.localeCompare(b.codigo);
  });
}

// obtenerCategorias / obtenerTorres / obtenerSalas
// No reciben nada. Devuelven la lista completa (copia en memoria).
export function obtenerCategorias(): Categoria[] {
  return listaCategorias;
}

export function obtenerTorres(): Torre[] {
  return listaTorres;
}

export function obtenerSalas(): Sala[] {
  return listaSalas;
}

// obtenerSalasDeTorre
// Recibe: la letra de una torre. Devuelve: solo las salas de esa torre.
export function obtenerSalasDeTorre(letraTorre: string): Sala[] {
  const salasDeTorre: Sala[] = [];
  for (const sala of listaSalas) {
    if (sala.torre === letraTorre) {
      salasDeTorre.push(sala);
    }
  }
  return salasDeTorre;
}

// obtenerCategoriaPorClave
// Recibe: la clave de una categoría (ej: 'insumo'). Devuelve: la categoría, o undefined.
export function obtenerCategoriaPorClave(clave: string): Categoria | undefined {
  for (const categoria of listaCategorias) {
    if (categoria.clave === clave) {
      return categoria;
    }
  }
  return undefined;
}

// buscarIdSala / buscarIdTorre
// Reciben: el código de una sala ('B307') o la letra de una torre ('B').
// Devuelven: su id de Django, o undefined si no existe. El back pide ids;
// el front solo conoce códigos y letras.
export function buscarIdSala(codigo: string): number | undefined {
  for (const sala of listaSalas) {
    if (sala.codigo === codigo) {
      return sala.id;
    }
  }
  return undefined;
}

function buscarIdTorre(letra: string): number | undefined {
  for (const torre of listaTorres) {
    if (torre.letra === letra) {
      return torre.id;
    }
  }
  return undefined;
}

// agregarCategoria / agregarTorre / agregarSala
// Reciben: el dato nuevo, YA VALIDADO (ver utils/configuracion.ts).
// Devuelven: una promesa con true si Django lo guardó, o false si falló.
// Primero se guarda en el back y, si funcionó, se agrega a la memoria lo que
// DEVOLVIÓ el back (así queda con su id).
export async function agregarCategoria(categoria: Categoria): Promise<boolean> {
  let descripcion = '';
  if (categoria.descripcion !== undefined) {
    descripcion = categoria.descripcion;
  }
  try {
    const respuesta = await pedirApi('/categorias/', 'POST', {
      nombre: categoria.nombre,
      descripcion: descripcion,
      usa_stock_minimo: categoria.usaStockMinimo,
      usa_numero_serie: categoria.usaNumeroSerie === true,
    });
    listaCategorias.push(convertirCategoria(respuesta as CategoriaApi));
  } catch (error) {
    console.error('Error al agregar la categoría:', error);
    return false;
  }
  ordenarListas();
  return true;
}

export async function agregarTorre(torre: Torre): Promise<boolean> {
  try {
    const respuesta = await pedirApi('/torres/', 'POST', { letra: torre.letra });
    listaTorres.push(convertirTorre(respuesta as TorreApi));
  } catch (error) {
    console.error('Error al agregar la torre:', error);
    return false;
  }
  ordenarListas();
  return true;
}

// agregarSala: el back pide el id de la torre. Si la torre todavía no existe
// (puede pasar en la carga desde Excel con una torre nueva), primero se crea.
export async function agregarSala(sala: Sala): Promise<boolean> {
  if (buscarIdTorre(sala.torre) === undefined) {
    const seCreoTorre = await agregarTorre({ letra: sala.torre });
    if (!seCreoTorre) {
      return false;
    }
  }
  try {
    const respuesta = await pedirApi('/salas/', 'POST', {
      torre: buscarIdTorre(sala.torre),
      numero: sala.numero,
    });
    listaSalas.push(convertirSala(respuesta as SalaApi));
  } catch (error) {
    console.error('Error al agregar la sala:', error);
    return false;
  }
  ordenarListas();
  return true;
}
