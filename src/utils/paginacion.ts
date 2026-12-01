// paginacion.ts
// Funciones de ayuda para mostrar una lista larga por páginas
// (ej: el inventario de 12 en 12), en vez de todo de una vez.
// Cubre: HU-01 (listado del inventario con paginación)

import type { Recurso } from '../types/Recurso';

// Cuántos recursos se muestran en cada página del inventario.
// Eran 9 (CA-01.3, grilla de 3 x 3). Desde la EVA3 son 12: con los ~150 recursos
// de la planilla, 9 por página quedaba corto, y 12 se reparte parejo en filas de
// 3 o 4 tarjetas. El back entrega páginas de 18, pero da igual: el front las
// trae todas y aquí las vuelve a paginar de 12 en 12.
export const RECURSOS_POR_PAGINA = 12;

// calcularTotalPaginas
// Recibe: cuántos elementos hay y cuántos caben por página.
// Devuelve: cuántas páginas hacen falta (al menos 1, aunque la lista esté vacía).
// Ej: 13 recursos de 12 en 12 -> 2 páginas (Math.ceil redondea hacia arriba: 1,08 -> 2).
export function calcularTotalPaginas(cantidad: number, porPagina: number): number {
  const paginas = Math.ceil(cantidad / porPagina);
  if (paginas < 1) {
    return 1;
  }
  return paginas;
}

// obtenerRecursosDePagina
// Recibe: la lista completa de recursos, el número de página (parte en 1)
// y cuántos van por página.
// Devuelve: solo los recursos de esa página.
// Ej: página 2 de 12 en 12 -> desde la posición 12 hasta la 23.
export function obtenerRecursosDePagina(lista: Recurso[], pagina: number, porPagina: number): Recurso[] {
  const inicio = (pagina - 1) * porPagina;
  // slice(inicio, fin) copia una parte de la lista, sin cambiar la original
  return lista.slice(inicio, inicio + porPagina);
}
