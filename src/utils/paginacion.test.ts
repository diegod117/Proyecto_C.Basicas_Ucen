// paginacion.test.ts
// Tests de la paginación del inventario (utils/paginacion.ts): cuántas páginas
// hay y qué recursos trae cada una (EVA3, D5).
// Son funciones puras: no leen el reloj ni piden datos, así que no se simula nada.
// Correr solo este test: npx jest paginacion
// Cubre: HU-01, CA-01.3 (12 recursos por página desde la EVA3; eran 9), CA-01.4 (lista vacía), EVA3 testing (D5)

import type { Recurso } from '../types/Recurso';
import { RECURSOS_POR_PAGINA, calcularTotalPaginas, obtenerRecursosDePagina } from './paginacion';

// crearListaRecursos
// Recibe: cuántos recursos se quieren.
// Devuelve: una lista de recursos completos con ids 1, 2, 3...
// Para la paginación solo importa cuántos hay y en qué orden.
function crearListaRecursos(cantidad: number): Recurso[] {
  const lista: Recurso[] = [];
  for (let i = 1; i <= cantidad; i++) {
    lista.push({
      id: i,
      nombre: 'Recurso ' + i,
      categoria: 'insumo',
      ubicacion: { torre: 'B', sala: '307', bodega: 'Bodega 1', mueble: 'Mueble 1', codigo: 'B307-B1-M1' },
      cantidades: { disponible: 1, en_uso: 0, danado: 0, en_mantencion: 0, dado_de_baja: 0 },
    });
  }
  return lista;
}

// obtenerIds
// Recibe: una lista de recursos. Devuelve: solo sus ids, para comparar fácil.
function obtenerIds(lista: Recurso[]): number[] {
  const ids: number[] = [];
  for (const recurso of lista) {
    ids.push(recurso.id);
  }
  return ids;
}

describe('paginacion', () => {
  test('redondea hacia arriba el total de páginas', () => {
    expect(calcularTotalPaginas(13, RECURSOS_POR_PAGINA)).toBe(2);
    expect(calcularTotalPaginas(12, RECURSOS_POR_PAGINA)).toBe(1);
    expect(calcularTotalPaginas(24, RECURSOS_POR_PAGINA)).toBe(2);
  });

  test('con la lista vacía hay 1 página y no trae recursos', () => {
    // Siempre hay al menos 1 página, aunque no haya recursos (se ve el mensaje de CA-01.4)
    expect(calcularTotalPaginas(0, RECURSOS_POR_PAGINA)).toBe(1);
    expect(obtenerRecursosDePagina([], 1, RECURSOS_POR_PAGINA)).toEqual([]);
  });

  test('la primera página trae 12 y la última solo lo que sobra', () => {
    const lista = crearListaRecursos(13);

    expect(obtenerIds(obtenerRecursosDePagina(lista, 1, RECURSOS_POR_PAGINA))).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(obtenerIds(obtenerRecursosDePagina(lista, 2, RECURSOS_POR_PAGINA))).toEqual([13]);
  });

  test('una página fuera de rango no trae recursos', () => {
    // Con 13 recursos solo hay 2 páginas: la 3 no existe
    expect(obtenerRecursosDePagina(crearListaRecursos(13), 3, RECURSOS_POR_PAGINA)).toEqual([]);
  });
});
