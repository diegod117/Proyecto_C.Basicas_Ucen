// buscadorRecurso.ts
// Busca recursos por texto para el buscador de los formularios de reserva e
// incidencia (EVA3). Con los ~150 recursos de la planilla, un <select> largo
// ya no servía para encontrar uno.
// Es una función pura: recibe la lista por parámetro y no pide nada al back.
// Cubre: HU-03 (elegir el recurso a reservar), HU-04 (recurso afectado)

import type { Recurso } from '../types/Recurso';
import { prepararTextoParaBuscar } from './filtrosInventario';

// Cuántos resultados se dibujan como máximo. Con más, la lista queda muy
// larga; se le pide al usuario que escriba más para acotar.
export const MAXIMO_RESULTADOS = 20;

// Resultado de una búsqueda: los recursos a mostrar y cuántos coincidían en total
export interface ResultadoBusqueda {
  recursos: Recurso[];
  total: number;
}

// textoDondeBuscar
// Recibe: un recurso. Devuelve: su nombre, ubicación y categoría juntos, en
// minúsculas y sin tildes. Así se puede buscar "b307" o "instrumento".
function textoDondeBuscar(recurso: Recurso): string {
  return prepararTextoParaBuscar(recurso.nombre + ' ' + recurso.ubicacion.codigo + ' ' + recurso.categoria);
}

// buscarRecursos
// Recibe: la lista de recursos, lo que escribió el usuario y el máximo a mostrar.
// Devuelve: los recursos donde aparecen TODAS las palabras escritas (en
// cualquier orden: "fluke multimetro" encuentra "Multímetro Fluke 87V"),
// cortados al máximo, y el total de coincidencias.
// Con el texto vacío coinciden todos.
export function buscarRecursos(lista: Recurso[], texto: string, maximo: number): ResultadoBusqueda {
  // split(' ') separa por espacios; filter quita los vacíos de los espacios dobles
  const palabras = prepararTextoParaBuscar(texto).split(' ').filter((palabra) => palabra !== '');

  const coinciden: Recurso[] = [];
  for (const recurso of lista) {
    const donde = textoDondeBuscar(recurso);
    let estanTodas = true;
    for (const palabra of palabras) {
      if (!donde.includes(palabra)) {
        estanTodas = false;
      }
    }
    if (estanTodas) {
      coinciden.push(recurso);
    }
  }

  return { recursos: coinciden.slice(0, maximo), total: coinciden.length };
}
