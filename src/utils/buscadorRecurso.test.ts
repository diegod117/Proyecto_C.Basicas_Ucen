// buscadorRecurso.test.ts
// Tests de la búsqueda de recursos por texto (utils/buscadorRecurso.ts, EVA3).
// Es una función pura: no se simula nada.
// Correr solo este test: npx jest buscadorRecurso
// Cubre: HU-03 (elegir el recurso a reservar), HU-04 (recurso afectado)

import type { Recurso } from '../types/Recurso';
import { buscarRecursos } from './buscadorRecurso';

// crearRecurso
// Recibe: id, nombre, código de ubicación y categoría.
// Devuelve: un recurso completo con esos datos (lo demás da igual para buscar).
function crearRecurso(id: number, nombre: string, codigo: string, categoria: string): Recurso {
  return {
    id: id,
    nombre: nombre,
    categoria: categoria,
    ubicacion: { torre: codigo.charAt(0), sala: codigo.slice(1, 4), bodega: 'Bodega 1', mueble: 'Mueble 1', codigo: codigo },
    cantidades: { disponible: 1, en_uso: 0, danado: 0, en_mantencion: 0, dado_de_baja: 0 },
  };
}

const lista: Recurso[] = [
  crearRecurso(1, 'Multímetro Fluke 87V', 'B307-B1-M2', 'instrumento'),
  crearRecurso(2, 'Termómetro digital', 'C210-B1-M1', 'instrumento'),
  crearRecurso(3, 'Guantes de nitrilo', 'B307-B1-M1', 'insumo'),
];

describe('buscarRecursos', () => {
  test('con el texto vacío devuelve todos', () => {
    const resultado = buscarRecursos(lista, '', 20);
    expect(resultado.total).toBe(3);
    expect(resultado.recursos.length).toBe(3);
  });

  test('no importan las mayúsculas ni las tildes', () => {
    const resultado = buscarRecursos(lista, 'TERMOMETRO', 20);
    expect(resultado.recursos.map((r) => r.id)).toEqual([2]);
  });

  test('busca también por sala y categoría, con varias palabras en cualquier orden', () => {
    expect(buscarRecursos(lista, 'b307', 20).recursos.map((r) => r.id)).toEqual([1, 3]);
    expect(buscarRecursos(lista, 'insumo', 20).recursos.map((r) => r.id)).toEqual([3]);
    expect(buscarRecursos(lista, 'fluke multimetro', 20).recursos.map((r) => r.id)).toEqual([1]);
  });

  test('corta al máximo pero informa el total', () => {
    const resultado = buscarRecursos(lista, '', 2);
    expect(resultado.recursos.length).toBe(2);
    expect(resultado.total).toBe(3);
  });

  test('sin coincidencias devuelve una lista vacía', () => {
    expect(buscarRecursos(lista, 'osciloscopio', 20)).toEqual({ recursos: [], total: 0 });
  });
});
