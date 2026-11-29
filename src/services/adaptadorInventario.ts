// adaptadorInventario.ts
// Adaptador de los recursos: convierte un recurso del JSON de Django (snake_case,
// con ids) al Recurso que ya usaba el front y, al revés, arma el JSON para crear uno.
// Así los componentes NO cambian: siguen recibiendo los mismos tipos de antes.
// Categorías, torres y salas están en adaptadorConfiguracion.ts y el historial
// en adaptadorMovimiento.ts (para que cada archivo quede corto).
// Si el back cambia el nombre de un campo, solo se arregla aquí.
// No usa fetch, por eso se puede probar sola (adaptadorInventario.test.ts).
// Cubre: EVA3, conexión front-back (J8), HU-01, HU-11, HU-12, HU-13

import type { Categoria } from '../types/Configuracion';
import type { Recurso, Unidad } from '../types/Recurso';
import type { RecursoApi, RecursoParaApi } from '../types/InventarioApi';
import { crearClaveCategoria } from '../utils/configuracion';

// textoOpcional
// Django manda '' cuando un texto opcional está vacío; el front usa undefined
// (los campos con "?"), así la ficha sigue mostrando "Sin marca", etc.
function textoOpcional(texto: string): string | undefined {
  if (texto === '') {
    return undefined;
  }
  return texto;
}

// textoOVacio
// Al revés que textoOpcional: undefined (sin dato) se manda a Django como ''.
function textoOVacio(texto: string | undefined): string {
  if (texto === undefined) {
    return '';
  }
  return texto;
}

// buscarCategoriaPorId
// Recibe el id de Django y la lista de categorías. Devuelve la categoría o undefined.
function buscarCategoriaPorId(id: number, categorias: Categoria[]): Categoria | undefined {
  for (const categoria of categorias) {
    if (categoria.id === id) {
      return categoria;
    }
  }
  return undefined;
}

// convertirRecurso
// Recibe: un recurso de Django y las categorías ya cargadas.
// Devuelve: el Recurso del front (con su categoría como clave y su ubicación armada).
export function convertirRecurso(recursoApi: RecursoApi, categorias: Categoria[]): Recurso {
  const categoria = buscarCategoriaPorId(recursoApi.categoria, categorias);
  let claveCategoria = crearClaveCategoria(recursoApi.categoria_nombre);
  if (categoria !== undefined) {
    claveCategoria = categoria.clave;
  }

  // El código de la sala es la letra de la torre + el número ("B307" = "B" + "307"),
  // así que el número es lo que queda después de la letra.
  const numeroSala = recursoApi.sala_codigo.slice(recursoApi.torre.length);

  const recurso: Recurso = {
    id: recursoApi.id,
    nombre: recursoApi.nombre,
    categoria: claveCategoria,
    ubicacion: {
      torre: recursoApi.torre,
      sala: numeroSala,
      bodega: recursoApi.bodega,
      mueble: recursoApi.mueble,
      codigo: recursoApi.codigo_ubicacion,
    },
    // Las cantidades las calcula Django (si hay unidades, las cuenta él)
    cantidades: recursoApi.cantidades,
    numeroSerie: textoOpcional(recursoApi.numero_serie),
    marca: textoOpcional(recursoApi.marca),
    proveedor: textoOpcional(recursoApi.proveedor),
    observacion: textoOpcional(recursoApi.observacion),
  };
  if (recursoApi.stock_minimo !== null) {
    recurso.stockMinimo = recursoApi.stock_minimo;
  }
  if (recursoApi.fecha_adquisicion !== null) {
    recurso.fechaAdquisicion = recursoApi.fecha_adquisicion;
  }

  // Las unidades solo existen en equipos e instrumentos (HU-12). Si la categoría
  // usa número de serie, el recurso lleva la lista aunque esté vacía: así la
  // ficha muestra la tabla de unidades y los formularios piden el n° de serie.
  let usaUnidades = recursoApi.unidades.length > 0;
  if (categoria !== undefined && categoria.usaNumeroSerie === true) {
    usaUnidades = true;
  }
  if (usaUnidades) {
    const unidades: Unidad[] = [];
    for (const unidadApi of recursoApi.unidades) {
      unidades.push({ id: unidadApi.id, numero: unidadApi.numero, estado: unidadApi.estado });
    }
    recurso.unidades = unidades;
  }
  return recurso;
}

// armarRecursoParaApi
// Recibe: un recurso armado por el formulario (utils/nuevoRecurso.ts) y los ids
//         de Django de su categoría y su sala.
// Devuelve: el JSON para crearlo en el back, con sus unidades (n° de serie).
// Los textos opcionales vacíos van como '' y los números o fechas sin valor, como null.
export function armarRecursoParaApi(recurso: Recurso, idCategoria: number, idSala: number): RecursoParaApi {
  const numeros: string[] = [];
  if (recurso.unidades !== undefined) {
    for (const unidad of recurso.unidades) {
      numeros.push(unidad.numero);
    }
  }

  let stockMinimo: number | null = null;
  if (recurso.stockMinimo !== undefined) {
    stockMinimo = recurso.stockMinimo;
  }
  let fecha: string | null = null;
  if (recurso.fechaAdquisicion !== undefined && recurso.fechaAdquisicion !== '') {
    fecha = recurso.fechaAdquisicion;
  }

  // Con unidades, Django cuenta las unidades: la cantidad suelta va en 0
  let cantidadDisponible = recurso.cantidades.disponible;
  if (numeros.length > 0) {
    cantidadDisponible = 0;
  }

  return {
    nombre: recurso.nombre,
    categoria: idCategoria,
    sala: idSala,
    bodega: recurso.ubicacion.bodega,
    mueble: recurso.ubicacion.mueble,
    cantidad_disponible: cantidadDisponible,
    unidades: numeros,
    numero_serie: textoOVacio(recurso.numeroSerie),
    marca: textoOVacio(recurso.marca),
    proveedor: textoOVacio(recurso.proveedor),
    observacion: textoOVacio(recurso.observacion),
    stock_minimo: stockMinimo,
    fecha_adquisicion: fecha,
  };
}
