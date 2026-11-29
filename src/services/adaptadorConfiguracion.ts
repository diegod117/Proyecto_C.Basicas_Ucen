// adaptadorConfiguracion.ts
// Convierte las categorías, torres y salas que manda Django a los tipos del
// front (types/Configuracion.ts). Las usan configuracionService y adaptadorInventario.
// No usa fetch, por eso se puede probar solo (adaptadorInventario.test.ts).
// Cubre: EVA3, conexión front-back (J8), RF-08, RF-10, RNF-05

import type { Categoria, Torre, Sala } from '../types/Configuracion';
import type { CategoriaApi, TorreApi, SalaApi } from '../types/InventarioApi';
import { crearClaveCategoria } from '../utils/configuracion';

// convertirCategoria
// Recibe una categoría de Django. Devuelve la Categoria del front.
// La "clave" no existe en el back: se arma con el nombre, igual que cuando el
// encargado crea una categoría ("Material de vidrio" → "material_de_vidrio").
// Así los recursos siguen guardando la clave en "categoria", como antes.
export function convertirCategoria(categoriaApi: CategoriaApi): Categoria {
  return {
    id: categoriaApi.id,
    clave: crearClaveCategoria(categoriaApi.nombre),
    nombre: categoriaApi.nombre,
    usaStockMinimo: categoriaApi.usa_stock_minimo,
    usaNumeroSerie: categoriaApi.usa_numero_serie,
    descripcion: categoriaApi.descripcion,
  };
}

// convertirTorre / convertirSala
// En el front la sala guarda la LETRA de su torre (no el id), como antes.
export function convertirTorre(torreApi: TorreApi): Torre {
  return { id: torreApi.id, letra: torreApi.letra };
}

export function convertirSala(salaApi: SalaApi): Sala {
  return {
    id: salaApi.id,
    codigo: salaApi.codigo,
    torre: salaApi.torre_letra,
    numero: salaApi.numero,
  };
}
