// adaptadorInventario.test.ts
// Tests de los adaptadores del inventario (EVA3, J8): revisan que el JSON de
// Django se convierta bien a los tipos del front, y al revés.
// No usan fetch ni el servidor: los adaptadores son funciones normales.
// Correr solo este test: npx jest adaptadorInventario
// Cubre: EVA3, conexión front-back (J8), HU-06, HU-11, HU-12

import { convertirCategoria, convertirSala } from './adaptadorConfiguracion';
import { convertirRecurso, armarRecursoParaApi } from './adaptadorInventario';
import { convertirMovimiento } from './adaptadorMovimiento';
import type { Categoria } from '../types/Configuracion';
import type { RecursoApi } from '../types/InventarioApi';

// Categorías como quedan en el front después de cargarlas (con su id de Django)
const categorias: Categoria[] = [
  { id: 1, clave: 'instrumento', nombre: 'Instrumento', usaStockMinimo: false, usaNumeroSerie: true },
  { id: 2, clave: 'insumo', nombre: 'Insumo', usaStockMinimo: true, usaNumeroSerie: false },
];

// crearRecursoApi
// Devuelve un recurso NUEVO como lo manda Django (un multímetro con 2 unidades).
// Cada test cambia después los campos que necesita.
function crearRecursoApi(): RecursoApi {
  return {
    id: 7,
    nombre: 'Multímetro Fluke 87V',
    categoria: 1,
    categoria_nombre: 'Instrumento',
    sala: 3,
    sala_codigo: 'B307',
    torre: 'B',
    bodega: 'Bodega 1',
    mueble: 'Mueble 2',
    codigo_ubicacion: 'B307-B1-M2',
    cantidades: { disponible: 1, en_uso: 0, danado: 1, en_mantencion: 0, dado_de_baja: 0 },
    unidades: [
      { id: 40, numero: 'FLK-0001', estado: 'disponible' },
      { id: 41, numero: 'FLK-0002', estado: 'danado' },
    ],
    numero_serie: '',
    marca: 'Fluke',
    proveedor: '',
    observacion: '',
    stock_minimo: null,
    fecha_adquisicion: '2024-03-15',
  };
}

describe('convertirCategoria y convertirSala', () => {
  test('la clave de la categoría se arma con el nombre, sin tildes', () => {
    const categoria = convertirCategoria({
      id: 9, nombre: 'Óptica y Calor', descripcion: 'Lentes', usa_stock_minimo: false, usa_numero_serie: true,
    });
    expect(categoria.clave).toBe('optica_y_calor');
    expect(categoria.id).toBe(9);
    expect(categoria.usaNumeroSerie).toBe(true);
  });

  test('la sala guarda la letra de su torre', () => {
    const sala = convertirSala({ id: 3, torre: 1, torre_letra: 'B', numero: '307', codigo: 'B307' });
    expect(sala).toEqual({ id: 3, codigo: 'B307', torre: 'B', numero: '307' });
  });
});

describe('convertirRecurso', () => {
  test('arma la ubicación, la clave de la categoría y las unidades con su id', () => {
    const recurso = convertirRecurso(crearRecursoApi(), categorias);

    expect(recurso.categoria).toBe('instrumento');
    expect(recurso.ubicacion).toEqual({
      torre: 'B', sala: '307', bodega: 'Bodega 1', mueble: 'Mueble 2', codigo: 'B307-B1-M2',
    });
    expect(recurso.unidades).toEqual([
      { id: 40, numero: 'FLK-0001', estado: 'disponible' },
      { id: 41, numero: 'FLK-0002', estado: 'danado' },
    ]);
    expect(recurso.cantidades.danado).toBe(1);
    expect(recurso.fechaAdquisicion).toBe('2024-03-15');
  });

  test('los textos vacíos de Django quedan como undefined (la ficha muestra "Sin ...")', () => {
    const recurso = convertirRecurso(crearRecursoApi(), categorias);
    expect(recurso.marca).toBe('Fluke');
    expect(recurso.proveedor).toBeUndefined();
    expect(recurso.stockMinimo).toBeUndefined();
  });

  test('un insumo no lleva lista de unidades y conserva su stock mínimo', () => {
    const recursoApi = crearRecursoApi();
    recursoApi.categoria = 2;
    recursoApi.categoria_nombre = 'Insumo';
    recursoApi.unidades = [];
    recursoApi.stock_minimo = 5;
    const recurso = convertirRecurso(recursoApi, categorias);
    expect(recurso.categoria).toBe('insumo');
    expect(recurso.unidades).toBeUndefined();
    expect(recurso.stockMinimo).toBe(5);
  });

  test('un instrumento sin unidades lleva la lista vacía', () => {
    const recursoApi = crearRecursoApi();
    recursoApi.unidades = [];
    const recurso = convertirRecurso(recursoApi, categorias);
    expect(recurso.unidades).toEqual([]);
  });
});

describe('armarRecursoParaApi', () => {
  test('manda los ids, los números de serie y null en lo que no tiene valor', () => {
    const recursoApi = crearRecursoApi();
    recursoApi.fecha_adquisicion = null;
    const recurso = convertirRecurso(recursoApi, categorias);
    const datos = armarRecursoParaApi(recurso, 1, 3);

    expect(datos.categoria).toBe(1);
    expect(datos.sala).toBe(3);
    expect(datos.unidades).toEqual(['FLK-0001', 'FLK-0002']);
    // Con unidades, Django las cuenta: la cantidad suelta va en 0
    expect(datos.cantidad_disponible).toBe(0);
    expect(datos.proveedor).toBe('');
    expect(datos.fecha_adquisicion).toBeNull();
  });
});

describe('convertirMovimiento', () => {
  test('una entrada sin estado de origen queda como "disponible" y conserva su fecha', () => {
    const registro = convertirMovimiento({
      id: 12, tipo: 'entrada', subtipo: 'reposicion', recurso: 7, unidad_numero: '',
      estado_anterior: '', estado_nuevo: 'disponible', cantidad: 5, motivo: 'Llegó el pedido',
      valor_anterior: '', valor_nuevo: 'Disponible', fecha: '2026-10-01T11:20:00-03:00',
      fecha_movimiento: '2026-09-30', usuario_nombre: 'Pedro Soto',
    });

    expect(registro.recursoId).toBe(7);
    expect(registro.estadoAnterior).toBe('disponible');
    expect(registro.fecha).toBe('2026-10-01 11:20');
    expect(registro.subtipo).toBe('reposicion');
    expect(registro.fechaMovimiento).toBe('2026-09-30');
    expect(registro.unidad).toBeUndefined();
    expect(registro.usuario).toBe('Pedro Soto');
  });
});
