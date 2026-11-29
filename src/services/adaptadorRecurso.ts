// adaptadorRecurso.ts
// "Adaptador" de los recursos: convierte el JSON que manda Django
// (/api/recursos/, en snake_case) al tipo Recurso del front, y al revés
// arma el JSON que se envía al back para crear un recurso.
// Está separado de recursosService.ts para que ese archivo no crezca tanto.
// Cubre: EVA3 J8 (conexión con el back), HU-01, HU-11, HU-12, HU-13

import type { Recurso, Unidad, EstadoRecurso, CantidadesPorEstado } from '../types/Recurso';
import { obtenerCategoriaPorId, obtenerCategoriaPorClave, obtenerIdSala } from './configuracionService';
import { crearClaveCategoria } from '../utils/configuracion';

// Forma de una unidad dentro del JSON de un recurso (UnidadSerializer del back)
interface UnidadApi {
  id: number;
  numero: string;
  estado: EstadoRecurso;
}

// Forma de un recurso en el JSON de Django (RecursoSerializer).
// Solo se escriben los campos que usa el front.
interface RecursoApi {
  id: number;
  nombre: string;
  categoria: number; // id de la categoría
  categoria_nombre: string;
  sala_codigo: string; // "B307"
  torre: string; // "B"
  bodega: string;
  mueble: string;
  codigo_ubicacion: string; // "B307-B1-M2", lo arma el back
  cantidades: CantidadesPorEstado; // las calcula el back (contando unidades si tiene)
  unidades: UnidadApi[];
  numero_serie: string;
  marca: string;
  proveedor: string;
  observacion: string;
  stock_minimo: number | null;
  fecha_adquisicion: string | null; // "AAAA-MM-DD"
}

// Lo que se envía en el POST /api/recursos/. El back pide los ids de la
// categoría y de la sala; las cantidades calculadas y el código no se envían.
export interface CuerpoRecursoApi {
  nombre: string;
  categoria: number;
  sala: number;
  bodega: string;
  mueble: string;
  cantidad_disponible: number;
  numero_serie: string;
  marca: string;
  proveedor: string;
  observacion: string;
  stock_minimo: number | null;
  fecha_adquisicion: string | null;
}

// textoOVacio
// Recibe: un texto del back. Devuelve: el texto, o undefined si venía vacío
// (así la ficha sigue mostrando "No registrado", igual que antes).
function textoOVacio(texto: string): string | undefined {
  if (texto === '') {
    return undefined;
  }
  return texto;
}

// textoParaApi
// Recibe: un texto opcional del front. Devuelve: el texto, o '' si no tiene
// (es lo contrario de textoOVacio: el back espera '' en los campos vacíos).
function textoParaApi(texto: string | undefined): string {
  if (texto === undefined) {
    return '';
  }
  return texto;
}

// convertirUnidad
// Recibe: una unidad del back. Devuelve: la Unidad del front, con su id
// (el id se necesita después para registrar movimientos de esa unidad).
function convertirUnidad(unidadApi: UnidadApi): Unidad {
  return { id: unidadApi.id, numero: unidadApi.numero, estado: unidadApi.estado };
}

// convertirRecurso
// Recibe: un recurso tal como lo manda el back (unknown = forma desconocida).
// Devuelve: el Recurso del front.
// - La categoría del front es su CLAVE: se busca por id en la configuración
//   (o se calcula desde el nombre, si no estuviera cargada).
// - La sala del front es solo el número: "B307" sin la letra de la torre → "307".
// - "unidades" solo existe si la categoría usa número de serie (igual que el
//   back): así los formularios saben si mover unidades o cantidades.
export function convertirRecurso(datos: unknown): Recurso {
  const recursoApi = datos as RecursoApi;

  const categoria = obtenerCategoriaPorId(recursoApi.categoria);
  let claveCategoria = crearClaveCategoria(recursoApi.categoria_nombre);
  let usaNumeroSerie = false;
  if (categoria !== undefined) {
    claveCategoria = categoria.clave;
    usaNumeroSerie = categoria.usaNumeroSerie === true;
  }

  const recurso: Recurso = {
    id: recursoApi.id,
    nombre: recursoApi.nombre,
    categoria: claveCategoria,
    ubicacion: {
      torre: recursoApi.torre,
      sala: recursoApi.sala_codigo.slice(recursoApi.torre.length),
      bodega: recursoApi.bodega,
      mueble: recursoApi.mueble,
      codigo: recursoApi.codigo_ubicacion,
    },
    cantidades: recursoApi.cantidades,
    numeroSerie: textoOVacio(recursoApi.numero_serie),
    marca: textoOVacio(recursoApi.marca),
    proveedor: textoOVacio(recursoApi.proveedor),
    observacion: textoOVacio(recursoApi.observacion),
    // Se escriben aunque queden undefined: así, al copiar este recurso sobre
    // el de la memoria (volverAPedirRecurso), también se borran si ya no tiene
    stockMinimo: undefined,
    fechaAdquisicion: undefined,
  };

  if (usaNumeroSerie) {
    const unidades: Unidad[] = [];
    for (const unidadApi of recursoApi.unidades) {
      unidades.push(convertirUnidad(unidadApi));
    }
    recurso.unidades = unidades;
  }
  if (recursoApi.stock_minimo !== null) {
    recurso.stockMinimo = recursoApi.stock_minimo;
  }
  if (recursoApi.fecha_adquisicion !== null) {
    recurso.fechaAdquisicion = recursoApi.fecha_adquisicion;
  }
  return recurso;
}

// armarCuerpoRecurso
// Recibe: un recurso nuevo armado con armarRecurso (utils/nuevoRecurso.ts).
// Devuelve: el JSON para el POST, o null si su categoría o su sala no
// existen en la configuración (sin sus ids el back no lo puede guardar).
// Los equipos con número de serie parten con cantidad_disponible = 0: sus
// unidades se crean después, una por una, en /api/unidades/.
export function armarCuerpoRecurso(recurso: Recurso): CuerpoRecursoApi | null {
  const categoria = obtenerCategoriaPorClave(recurso.categoria);
  const idSala = obtenerIdSala(recurso.ubicacion.torre, recurso.ubicacion.sala);
  if (categoria === undefined || categoria.id === undefined || idSala === undefined) {
    return null;
  }

  let cantidadDisponible = recurso.cantidades.disponible;
  if (recurso.unidades !== undefined) {
    cantidadDisponible = 0;
  }

  // El back no acepta undefined: los números y fechas que faltan van como null
  let stockMinimo: number | null = null;
  if (recurso.stockMinimo !== undefined) {
    stockMinimo = recurso.stockMinimo;
  }
  let fechaAdquisicion: string | null = null;
  if (recurso.fechaAdquisicion !== undefined) {
    fechaAdquisicion = recurso.fechaAdquisicion;
  }

  return {
    nombre: recurso.nombre,
    categoria: categoria.id,
    sala: idSala,
    bodega: recurso.ubicacion.bodega,
    mueble: recurso.ubicacion.mueble,
    cantidad_disponible: cantidadDisponible,
    numero_serie: textoParaApi(recurso.numeroSerie),
    marca: textoParaApi(recurso.marca),
    proveedor: textoParaApi(recurso.proveedor),
    observacion: textoParaApi(recurso.observacion),
    stock_minimo: stockMinimo,
    fecha_adquisicion: fechaAdquisicion,
  };
}
