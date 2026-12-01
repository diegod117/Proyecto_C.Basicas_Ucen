// InventarioApi.ts
// Moldes del JSON que entrega la API de Django para el inventario: categorías,
// torres, salas, recursos, unidades y movimientos (historial).
// Los nombres van en snake_case porque así los manda el back; los adaptadores
// (services/adaptadorInventario.ts) los pasan a los tipos del front.
// Cubre: EVA3, conexión front-back (J8)

import type { CantidadesPorEstado, EstadoRecurso } from './Recurso';
import type { TipoMovimiento, TipoEntrada, TipoSalida } from './CambioEstado';

// GET /api/categorias/
export interface CategoriaApi {
  id: number;
  nombre: string;
  descripcion: string;
  usa_stock_minimo: boolean;
  usa_numero_serie: boolean;
}

// GET /api/torres/
export interface TorreApi {
  id: number;
  letra: string;
}

// GET /api/salas/ ("torre" es el id; "torre_letra" la letra, ej: "B")
export interface SalaApi {
  id: number;
  torre: number;
  torre_letra: string;
  numero: string;
  codigo: string;
}

// Una unidad con número de serie, dentro de un recurso
export interface UnidadApi {
  id: number;
  numero: string;
  estado: EstadoRecurso;
}

// GET /api/recursos/ y /api/recursos/{id}/
// "categoria" y "sala" son ids; los *_nombre y *_codigo vienen listos para mostrar.
// "cantidades" la calcula Django (cuenta las unidades si el recurso las tiene).
export interface RecursoApi {
  id: number;
  nombre: string;
  categoria: number;
  categoria_nombre: string;
  sala: number;
  sala_codigo: string;
  torre: string;
  bodega: string;
  mueble: string;
  codigo_ubicacion: string;
  cantidades: CantidadesPorEstado;
  unidades: UnidadApi[];
  numero_serie: string;
  marca: string;
  proveedor: string;
  observacion: string;
  stock_minimo: number | null;
  fecha_adquisicion: string | null;
}

// GET /api/movimientos/ (un registro del historial, HU-06)
// Los campos que no aplican vienen como '' o null (ej: una entrada no tiene estado_anterior).
export interface MovimientoApi {
  id: number;
  tipo: TipoMovimiento;
  subtipo: string;
  recurso: number;
  unidad_numero: string;
  estado_anterior: EstadoRecurso | '';
  estado_nuevo: EstadoRecurso | '';
  cantidad: number;
  motivo: string;
  valor_anterior: string;
  valor_nuevo: string;
  fecha: string; // "2026-10-01T11:20:00-03:00"
  fecha_movimiento: string | null; // "AAAA-MM-DD", solo en las entradas
  usuario_nombre: string;
}

// Lo que se manda para crear un recurso (POST /api/recursos/importar/ o /api/recursos/)
export interface RecursoParaApi {
  nombre: string;
  categoria: number;
  sala: number;
  bodega: string;
  mueble: string;
  cantidad_disponible: number;
  unidades: string[]; // números de serie (vacía si el recurso no usa unidades)
  numero_serie: string;
  marca: string;
  proveedor: string;
  observacion: string;
  stock_minimo: number | null;
  fecha_adquisicion: string | null;
}

// Lo que se manda en un POST a /api/movimientos/ (ver README del back, sección 5.2).
// Los campos con "?" solo van en algunos tipos de movimiento.
export interface CuerpoMovimiento {
  tipo: 'cambio_estado' | 'entrada' | 'salida' | 'ajuste';
  recurso: number;
  motivo: string;
  // Las 5 cantidades reales de un ajuste de inventario (EVA3)
  cantidad_disponible?: number;
  cantidad_en_uso?: number;
  cantidad_danado?: number;
  cantidad_en_mantencion?: number;
  cantidad_dado_de_baja?: number;
  unidad?: number; // id de la unidad (equipos e instrumentos)
  estado_anterior?: EstadoRecurso; // estado de origen (insumos, reactivos...)
  estado_nuevo?: EstadoRecurso;
  cantidad?: number;
  subtipo?: TipoEntrada | TipoSalida;
  fecha_movimiento?: string;
  numero_unidad_nueva?: string; // n° de serie de la unidad que entra
}
