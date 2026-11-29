// filtrosInventario.test.ts
// Tests de los filtros del inventario (utils/filtrosInventario.ts): buscador
// sin tildes, filtros por categoría, laboratorio, estado y antigüedad (EVA3, D5).
// No se simula ningún servicio: este archivo solo usa utils/fechas y utils/antiguedad.
// El filtro de antigüedad lee la fecha de hoy, por eso ese test congela el reloj.
// Correr solo este test: npx jest filtrosInventario
// Cubre: HU-01, RF-02 (filtros), HU-13, RF-12, CA-13.3 (antigüedad), EVA3 testing (D5)

import type { Recurso, CantidadesPorEstado } from '../types/Recurso';
import { SIN_FILTRO, prepararTextoParaBuscar, hayFiltrosActivos, filtrarRecursos } from './filtrosInventario';

// crearRecurso
// Recibe: los datos que cambian entre un recurso y otro.
// Devuelve: un Recurso completo (ubicación con sus 5 datos y cantidades con los 5 estados).
function crearRecurso(
  id: number,
  nombre: string,
  categoria: string,
  sala: string,
  cantidades: CantidadesPorEstado,
  fechaAdquisicion?: string,
): Recurso {
  const recurso: Recurso = {
    id: id,
    nombre: nombre,
    categoria: categoria,
    ubicacion: { torre: 'B', sala: sala, bodega: 'Bodega 1', mueble: 'Mueble 1', codigo: 'B' + sala + '-B1-M1' },
    cantidades: cantidades,
  };
  if (fechaAdquisicion !== undefined) {
    recurso.fechaAdquisicion = fechaAdquisicion;
  }
  return recurso;
}

// Los 3 recursos de prueba
const multimetro = crearRecurso(1, 'Multímetro Fluke 87V', 'instrumento', '307',
  { disponible: 0, en_uso: 0, danado: 1, en_mantencion: 0, dado_de_baja: 0 }, '2026-03-01');
const termometro = crearRecurso(2, 'Termómetro digital', 'instrumento', '308',
  { disponible: 5, en_uso: 0, danado: 0, en_mantencion: 0, dado_de_baja: 0 }, '2023-05-10');
const guantes = crearRecurso(3, 'Guantes de nitrilo', 'insumo', '307',
  { disponible: 10, en_uso: 0, danado: 0, en_mantencion: 0, dado_de_baja: 0 });
const listaRecursos = [multimetro, termometro, guantes];

// nombres
// Recibe: una lista de recursos. Devuelve: solo sus nombres, para comparar fácil.
function nombres(lista: Recurso[]): string[] {
  const resultado: string[] = [];
  for (const recurso of lista) {
    resultado.push(recurso.nombre);
  }
  return resultado;
}

describe('filtrosInventario', () => {
  test('prepararTextoParaBuscar quita mayúsculas, tildes y espacios', () => {
    expect(prepararTextoParaBuscar('  Termómetro DIGITAL ')).toBe('termometro digital');
  });

  test('busca por nombre sin importar tildes ni mayúsculas', () => {
    const encontrados = filtrarRecursos(listaRecursos, 'MULTIMETRO', SIN_FILTRO, SIN_FILTRO, SIN_FILTRO, SIN_FILTRO);
    const ninguno = filtrarRecursos(listaRecursos, 'microscopio', SIN_FILTRO, SIN_FILTRO, SIN_FILTRO, SIN_FILTRO);

    expect(nombres(encontrados)).toEqual(['Multímetro Fluke 87V']);
    expect(ninguno).toEqual([]);
  });

  test('sin filtros devuelve todo y los filtros se combinan', () => {
    const todos = filtrarRecursos(listaRecursos, '', SIN_FILTRO, SIN_FILTRO, SIN_FILTRO, SIN_FILTRO);
    // Categoría instrumento + al menos una unidad dañada: solo el multímetro
    const danados = filtrarRecursos(listaRecursos, '', 'instrumento', SIN_FILTRO, 'danado', SIN_FILTRO);
    // Lo mismo, pero en el laboratorio B308: el multímetro está en B307, así que no queda nada
    const enB308 = filtrarRecursos(listaRecursos, '', 'instrumento', 'B308', 'danado', SIN_FILTRO);

    expect(todos.length).toBe(3);
    expect(nombres(danados)).toEqual(['Multímetro Fluke 87V']);
    expect(enB308).toEqual([]);
  });

  test('hayFiltrosActivos solo es true si hay un filtro elegido', () => {
    // Un buscador con puros espacios cuenta como vacío
    expect(hayFiltrosActivos('   ', SIN_FILTRO, SIN_FILTRO, SIN_FILTRO, SIN_FILTRO)).toBe(false);
    expect(hayFiltrosActivos('', 'instrumento', SIN_FILTRO, SIN_FILTRO, SIN_FILTRO)).toBe(true);
  });

  // El filtro de antigüedad compara con la fecha de HOY. Para que el test dé
  // siempre lo mismo, se congela el reloj de Jest en una fecha fija.
  describe('con el reloj fijo', () => {
    afterEach(() => {
      // Devolvemos el reloj de verdad, para que no afecte a otros tests
      jest.useRealTimers();
    });

    test('filtra por antigüedad con el reloj fijo', () => {
      // new Date(año, mes, día, hora, minuto): el mes parte en 0, así que 9 = octubre.
      // Se usa mediodía para que ninguna zona horaria cambie el día.
      jest.useFakeTimers();
      jest.setSystemTime(new Date(2026, 9, 31, 12, 0));

      const menosDeUnAnio = filtrarRecursos(listaRecursos, '', SIN_FILTRO, SIN_FILTRO, SIN_FILTRO, 'menos_1');
      const masDeDosAnios = filtrarRecursos(listaRecursos, '', SIN_FILTRO, SIN_FILTRO, SIN_FILTRO, 'mas_2');

      // Los guantes no tienen fecha de adquisición: no aparecen en ningún rango
      expect(nombres(menosDeUnAnio)).toEqual(['Multímetro Fluke 87V']);
      expect(nombres(masDeDosAnios)).toEqual(['Termómetro digital']);
    });
  });
});
