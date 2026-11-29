// configuracionService.ts
// Servicio de la configuración del sistema: categorías de recursos, torres
// y salas. Desde la EVA3 los datos vienen del back (Django) con pedirApi:
// /api/categorias/, /api/torres/ y /api/salas/. Igual que antes, se guarda
// una COPIA EN MEMORIA que se llena al iniciar sesión (cargarConfiguracion).
// Las páginas leen la copia (obtener...) y agregan datos con agregar...
// No hay funciones para borrar: un recurso o una reserva podría estar
// usando esa categoría o sala (el back tampoco lo deja, responde 400).
// Cubre: RF-08, RF-10, RNF-05 (agregar categorías, torres y salas sin programar)
//        EVA3 J8 (conexión con el back)

import { pedirApi, pedirTodasLasPaginas } from './api';
import type { Categoria, Torre, Sala } from '../types/Configuracion';
import { crearClaveCategoria } from '../utils/configuracion';

// Forma del JSON que entrega Django (snake_case, como en los serializers del back).
// Solo se usan dentro de este archivo, para convertirlos a los tipos del front.
interface CategoriaApi {
  id: number;
  nombre: string;
  descripcion: string;
  usa_stock_minimo: boolean;
  usa_numero_serie: boolean;
}

interface TorreApi {
  id: number;
  letra: string;
}

interface SalaApi {
  id: number;
  torre: number; // id de la torre
  torre_letra: string; // "B"
  numero: string; // "307"
  codigo: string; // "B307"
}

// Copias en memoria (parten vacías)
const listaCategorias: Categoria[] = [];
const listaTorres: Torre[] = [];
const listaSalas: Sala[] = [];

// convertirCategoria / convertirTorre / convertirSala ("adaptadores")
// Reciben: un elemento tal como lo manda el back (unknown = forma desconocida).
// Devuelven: el mismo dato con los nombres del front (camelCase).
// La clave de la categoría no existe en el back: se calcula desde el nombre,
// igual que cuando el encargado la crea (así "Instalación" → "instalacion").
function convertirCategoria(datos: unknown): Categoria {
  const categoriaApi = datos as CategoriaApi;
  return {
    id: categoriaApi.id,
    clave: crearClaveCategoria(categoriaApi.nombre),
    nombre: categoriaApi.nombre,
    descripcion: categoriaApi.descripcion,
    usaStockMinimo: categoriaApi.usa_stock_minimo,
    usaNumeroSerie: categoriaApi.usa_numero_serie,
  };
}

function convertirTorre(datos: unknown): Torre {
  const torreApi = datos as TorreApi;
  return { id: torreApi.id, letra: torreApi.letra };
}

function convertirSala(datos: unknown): Sala {
  const salaApi = datos as SalaApi;
  return {
    id: salaApi.id,
    codigo: salaApi.codigo,
    torre: salaApi.torre_letra,
    numero: salaApi.numero,
  };
}

// cargarConfiguracion
// No recibe nada. Pide las 3 listas al back (todas sus páginas) y llena las
// copias en memoria. La llama cargarTodosLosDatos() al iniciar sesión.
// Si el back falla, el ErrorApi sube hasta cargaDatos.ts, que muestra el aviso.
export async function cargarConfiguracion(): Promise<void> {
  const categorias = await pedirTodasLasPaginas('/categorias/');
  const torres = await pedirTodasLasPaginas('/torres/');
  const salas = await pedirTodasLasPaginas('/salas/');

  // splice(0, largo) vacía la lista sin crear otra: todos siguen usando la misma
  listaCategorias.splice(0, listaCategorias.length);
  for (const categoria of categorias) {
    listaCategorias.push(convertirCategoria(categoria));
  }
  listaTorres.splice(0, listaTorres.length);
  for (const torre of torres) {
    listaTorres.push(convertirTorre(torre));
  }
  listaSalas.splice(0, listaSalas.length);
  for (const sala of salas) {
    listaSalas.push(convertirSala(sala));
  }

  ordenarListas();
}

// ordenarListas
// Ordena las 3 listas para mostrarlas siempre igual:
// categorías por nombre, torres por letra y salas por código.
// localeCompare compara textos como un diccionario (respeta las tildes).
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
// Recibe: la clave de una categoría (ej: 'insumo').
// Devuelve: la categoría, o undefined si no existe.
export function obtenerCategoriaPorClave(clave: string): Categoria | undefined {
  for (const categoria of listaCategorias) {
    if (categoria.clave === clave) {
      return categoria;
    }
  }
  return undefined;
}

// obtenerCategoriaPorId
// Recibe: el id de Django de una categoría (viene en cada recurso).
// Devuelve: la categoría, o undefined si no está en la memoria.
export function obtenerCategoriaPorId(id: number): Categoria | undefined {
  for (const categoria of listaCategorias) {
    if (categoria.id === id) {
      return categoria;
    }
  }
  return undefined;
}

// obtenerIdSala
// Recibe: la letra de la torre y el número de la sala (ej: 'B' y '307').
// Devuelve: el id de Django de esa sala, o undefined si no existe.
// El back pide el id de la sala para guardar o mover un recurso.
export function obtenerIdSala(torre: string, numero: string): number | undefined {
  for (const sala of listaSalas) {
    if (sala.torre === torre && sala.numero === numero) {
      return sala.id;
    }
  }
  return undefined;
}

// buscarIdTorre
// Recibe: la letra de una torre. Devuelve: su id de Django, o undefined.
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
// Devuelven: una promesa con true si el back lo guardó, o false si falló.
// Primero se envía al back (POST) y, si funcionó, recién se agrega a la
// copia en memoria lo que RESPONDIÓ el back (ya trae su id).
// El detalle del error solo se ve en la consola (F12): el formulario
// muestra su propio mensaje.
export async function agregarCategoria(categoria: Categoria): Promise<boolean> {
  try {
    const respuesta = await pedirApi('/categorias/', 'POST', {
      nombre: categoria.nombre,
      descripcion: categoria.descripcion,
      usa_stock_minimo: categoria.usaStockMinimo,
      usa_numero_serie: categoria.usaNumeroSerie === true,
    });
    listaCategorias.push(convertirCategoria(respuesta));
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
    listaTorres.push(convertirTorre(respuesta));
  } catch (error) {
    console.error('Error al agregar la torre:', error);
    return false;
  }
  ordenarListas();
  return true;
}

export async function agregarSala(sala: Sala): Promise<boolean> {
  // El back no recibe la letra de la torre, sino su id
  const idTorre = buscarIdTorre(sala.torre);
  if (idTorre === undefined) {
    console.error('Error al agregar la sala: no existe la torre ' + sala.torre);
    return false;
  }
  try {
    const respuesta = await pedirApi('/salas/', 'POST', { torre: idTorre, numero: sala.numero });
    listaSalas.push(convertirSala(respuesta));
  } catch (error) {
    console.error('Error al agregar la sala:', error);
    return false;
  }
  ordenarListas();
  return true;
}
