// editarRecurso.test.ts
// Tests de las reglas del botón "Editar" (utils/editarRecurso.ts, EVA3):
// validar los datos, validar el ajuste de cantidades y qué categorías se ofrecen.
// Son funciones puras: no se simula nada.
// Correr solo este test: npx jest editarRecurso
// Cubre: HU-02, HU-06, RF-01, RF-08, RF-12

import type { Recurso } from '../types/Recurso';
import type { Categoria } from '../types/Configuracion';
import {
  categoriasCompatibles,
  datosEdicionDesdeRecurso,
  textosDesdeCantidades,
  validarAjuste,
  validarEdicionRecurso,
} from './editarRecurso';

const guantes: Recurso = {
  id: 3,
  nombre: 'Guantes de nitrilo',
  categoria: 'insumo',
  ubicacion: { torre: 'B', sala: '307', bodega: 'Bodega 1', mueble: 'Mueble 1', codigo: 'B307-B1-M1' },
  cantidades: { disponible: 10, en_uso: 0, danado: 0, en_mantencion: 0, dado_de_baja: 0 },
  marca: 'Ansell',
  stockMinimo: 5,
};

const categorias: Categoria[] = [
  { clave: 'insumo', nombre: 'Insumo', usaStockMinimo: true, usaNumeroSerie: false },
  { clave: 'reactivo', nombre: 'Reactivo', usaStockMinimo: true, usaNumeroSerie: false },
  { clave: 'instrumento', nombre: 'Instrumento', usaStockMinimo: false, usaNumeroSerie: true },
];

describe('datosEdicionDesdeRecurso', () => {
  test('llena el formulario con lo que tiene el recurso y deja vacío lo que no tiene', () => {
    const datos = datosEdicionDesdeRecurso(guantes);
    expect(datos.nombre).toBe('Guantes de nitrilo');
    expect(datos.marca).toBe('Ansell');
    expect(datos.stockMinimoTexto).toBe('5');
    expect(datos.proveedor).toBe('');
    expect(datos.fechaAdquisicion).toBe('');
  });
});

describe('validarEdicionRecurso', () => {
  const hoy = '2026-12-01';

  test('acepta los datos actuales', () => {
    expect(validarEdicionRecurso(datosEdicionDesdeRecurso(guantes), hoy)).toBe('');
  });

  test('rechaza el nombre vacío, el stock negativo y la fecha futura', () => {
    const datos = datosEdicionDesdeRecurso(guantes);
    expect(validarEdicionRecurso({ ...datos, nombre: '   ' }, hoy)).toBe('El nombre no puede quedar vacío.');
    expect(validarEdicionRecurso({ ...datos, stockMinimoTexto: '-1' }, hoy)).toBe(
      'El stock mínimo debe ser un número entero mayor o igual a 0.',
    );
    expect(validarEdicionRecurso({ ...datos, fechaAdquisicion: '2027-01-01' }, hoy)).toBe(
      'La fecha de adquisición no puede ser futura.',
    );
  });
});

describe('categoriasCompatibles', () => {
  test('un insumo solo puede pasar a categorías sin n° de serie', () => {
    const claves = categoriasCompatibles('insumo', categorias).map((c) => c.clave);
    expect(claves).toEqual(['insumo', 'reactivo']);
  });

  test('un instrumento solo puede pasar a categorías con n° de serie', () => {
    const claves = categoriasCompatibles('instrumento', categorias).map((c) => c.clave);
    expect(claves).toEqual(['instrumento']);
  });
});

describe('validarAjuste', () => {
  const actuales = guantes.cantidades;

  test('acepta cantidades distintas con motivo', () => {
    const textos = { ...textosDesdeCantidades(actuales), disponible: '8', danado: '1' };
    expect(validarAjuste(textos, 'Conteo de diciembre', actuales)).toBe('');
  });

  test('rechaza números negativos, decimales o vacíos', () => {
    const textos = textosDesdeCantidades(actuales);
    const error = 'Cada cantidad debe ser un número entero mayor o igual a 0.';
    expect(validarAjuste({ ...textos, danado: '-1' }, 'Conteo', actuales)).toBe(error);
    expect(validarAjuste({ ...textos, danado: '1.5' }, 'Conteo', actuales)).toBe(error);
    expect(validarAjuste({ ...textos, danado: '' }, 'Conteo', actuales)).toBe(error);
  });

  test('rechaza si nada cambió o si falta el motivo', () => {
    const textos = textosDesdeCantidades(actuales);
    expect(validarAjuste(textos, 'Conteo', actuales)).toBe(
      'Las cantidades son iguales a las actuales: no hay nada que ajustar.',
    );
    expect(validarAjuste({ ...textos, disponible: '9' }, '  ', actuales)).toBe(
      'Escribe el motivo del ajuste (ej: "Conteo de inventario de diciembre").',
    );
  });
});
