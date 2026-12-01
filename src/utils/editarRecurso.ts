// editarRecurso.ts
// Reglas del botón "Editar" de un recurso (EVA3): al recibir la app, el
// encargado revisa cada recurso y corrige sus datos y sus cantidades reales.
// - Los datos (nombre, categoría, marca...) se editan con PATCH /api/recursos/{id}/.
// - Las cantidades NO se editan directo: se registra un "Ajuste de inventario"
//   (POST /api/movimientos/), así el cambio queda en el historial (HU-06, RF-13).
// Son funciones puras: reciben todo por parámetro y no guardan nada.
// Cubre: HU-02 (ficha del recurso), HU-06 (historial), RF-01, RF-08, RF-12

import type { Recurso, CantidadesPorEstado, EstadoRecurso } from '../types/Recurso';
import type { Categoria } from '../types/Configuracion';

// Los 5 estados, en el orden en que se muestran en el formulario de ajuste
export const ESTADOS_AJUSTE: EstadoRecurso[] = ['disponible', 'en_uso', 'danado', 'en_mantencion', 'dado_de_baja'];

// Largo máximo del nombre: el mismo que acepta el back (Recurso.nombre)
const LARGO_MAXIMO_NOMBRE = 400;

// Datos del formulario "Datos del recurso". Los números van como texto porque
// así los entrega un <input>; se convierten al guardar.
export interface DatosEdicionRecurso {
  nombre: string;
  categoria: string; // clave de la categoría
  marca: string;
  proveedor: string;
  numeroSerie: string;
  observacion: string;
  stockMinimoTexto: string; // '' = sin stock mínimo
  fechaAdquisicion: string; // "AAAA-MM-DD", '' = sin fecha
}

// Cantidades del formulario de ajuste, como texto (una por estado)
export type TextosCantidades = Record<EstadoRecurso, string>;

// datosEdicionDesdeRecurso
// Recibe: un recurso. Devuelve: los datos para llenar el formulario con lo que tiene hoy.
// Los campos opcionales que no tiene quedan como texto vacío.
export function datosEdicionDesdeRecurso(recurso: Recurso): DatosEdicionRecurso {
  let stockMinimoTexto = '';
  if (recurso.stockMinimo !== undefined) {
    stockMinimoTexto = String(recurso.stockMinimo);
  }
  return {
    nombre: recurso.nombre,
    categoria: recurso.categoria,
    marca: recurso.marca ?? '',
    proveedor: recurso.proveedor ?? '',
    numeroSerie: recurso.numeroSerie ?? '',
    observacion: recurso.observacion ?? '',
    stockMinimoTexto: stockMinimoTexto,
    fechaAdquisicion: recurso.fechaAdquisicion ?? '',
  };
}

// usaSeriePorUnidad
// Recibe: una categoría. Devuelve: true si cada unidad lleva su n° de serie
// (misma regla de utils/unidades.ts, escrita aquí para no depender de los servicios).
function usaSeriePorUnidad(categoria: Categoria): boolean {
  if (categoria.usaNumeroSerie !== undefined) {
    return categoria.usaNumeroSerie;
  }
  return categoria.clave === 'instrumento' || categoria.clave === 'equipo';
}

// categoriasCompatibles
// Recibe: la clave de la categoría actual del recurso y todas las categorías.
// Devuelve: las categorías a las que se puede cambiar: las que se manejan
// IGUAL (con n° de serie por unidad, o por cantidades). Si un instrumento con
// unidades pasara a "insumo", sus unidades quedarían sin sentido.
export function categoriasCompatibles(claveActual: string, categorias: Categoria[]): Categoria[] {
  const actual = categorias.find((categoria) => categoria.clave === claveActual);
  if (actual === undefined) {
    return categorias;
  }
  return categorias.filter((categoria) => usaSeriePorUnidad(categoria) === usaSeriePorUnidad(actual));
}

// validarEdicionRecurso
// Recibe: los datos del formulario y la fecha de hoy ("AAAA-MM-DD").
// Devuelve: un mensaje de error, o '' si se puede guardar.
export function validarEdicionRecurso(datos: DatosEdicionRecurso, fechaHoy: string): string {
  const nombre = datos.nombre.trim();
  if (nombre === '') {
    return 'El nombre no puede quedar vacío.';
  }
  if (nombre.length > LARGO_MAXIMO_NOMBRE) {
    return 'El nombre es muy largo: máximo ' + LARGO_MAXIMO_NOMBRE + ' caracteres.';
  }
  if (datos.categoria === '') {
    return 'Elige una categoría.';
  }
  const stock = datos.stockMinimoTexto.trim();
  // Number.isInteger: "2.5" o "abc" no son enteros
  if (stock !== '' && (!Number.isInteger(Number(stock)) || Number(stock) < 0)) {
    return 'El stock mínimo debe ser un número entero mayor o igual a 0.';
  }
  // Las fechas "AAAA-MM-DD" se pueden comparar como texto: "2027-01-01" > "2026-12-01"
  if (datos.fechaAdquisicion !== '' && datos.fechaAdquisicion > fechaHoy) {
    return 'La fecha de adquisición no puede ser futura.';
  }
  return '';
}

// textosDesdeCantidades
// Recibe: las cantidades actuales. Devuelve: los mismos números como texto, para el formulario.
export function textosDesdeCantidades(cantidades: CantidadesPorEstado): TextosCantidades {
  return {
    disponible: String(cantidades.disponible),
    en_uso: String(cantidades.en_uso),
    danado: String(cantidades.danado),
    en_mantencion: String(cantidades.en_mantencion),
    dado_de_baja: String(cantidades.dado_de_baja),
  };
}

// validarAjuste
// Recibe: las cantidades escritas, el motivo y las cantidades actuales del recurso.
// Devuelve: un mensaje de error, o '' si se puede registrar el ajuste.
// Son las mismas reglas del back (inventario/movimientos.py, validar_ajuste).
export function validarAjuste(textos: TextosCantidades, motivo: string, actuales: CantidadesPorEstado): string {
  let hayCambios = false;
  for (const estado of ESTADOS_AJUSTE) {
    const texto = textos[estado].trim();
    const numero = Number(texto);
    if (texto === '' || !Number.isInteger(numero) || numero < 0) {
      return 'Cada cantidad debe ser un número entero mayor o igual a 0.';
    }
    if (numero !== actuales[estado]) {
      hayCambios = true;
    }
  }
  if (!hayCambios) {
    return 'Las cantidades son iguales a las actuales: no hay nada que ajustar.';
  }
  if (motivo.trim() === '') {
    return 'Escribe el motivo del ajuste (ej: "Conteo de inventario de diciembre").';
  }
  return '';
}

// cantidadesDesdeTextos
// Recibe: las cantidades escritas (ya validadas). Devuelve: los mismos valores como números.
export function cantidadesDesdeTextos(textos: TextosCantidades): CantidadesPorEstado {
  return {
    disponible: Number(textos.disponible),
    en_uso: Number(textos.en_uso),
    danado: Number(textos.danado),
    en_mantencion: Number(textos.en_mantencion),
    dado_de_baja: Number(textos.dado_de_baja),
  };
}
