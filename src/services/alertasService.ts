// alertasService.ts
// Servicio de las alertas del panel y del contador del menú. Desde la EVA3 (D3)
// las alertas las calcula Django en GET /api/alertas/ (incidencias/alertas.py):
// el front ya no las calcula, solo las pide y las convierte al tipo Alerta.
// Cubre: HU-05 (panel y contador), HU-09 y RF-04 (alertas automáticas),
//        CA-05.3 (desaparecen solas), CA-09.4 (sin duplicados, lo asegura el back)

import type { Alerta, AlertaApi } from '../types/Alerta';
import { pedirTodasLasPaginas, ErrorApi } from './api';
import { obtenerFechaActual } from '../utils/fechas';

// Copia en memoria de las alertas. Se llena con cargarAlertas().
let alertas: Alerta[] = [];

// convertirAlerta (adaptador)
// Recibe: una alerta como la manda Django y la fecha de la consulta.
// Devuelve: la alerta con los nombres del front.
// El id se arma con el recurso y el tipo: el back entrega como máximo una
// alerta por recurso y tipo, así que nunca se repite (sirve para la "key" de React).
export function convertirAlerta(alertaApi: AlertaApi, fechaConsulta: string): Alerta {
  return {
    id: 'alerta-' + alertaApi.recurso_id + '-' + alertaApi.tipo,
    recursoId: alertaApi.recurso_id,
    tipo: alertaApi.tipo,
    mensaje: alertaApi.mensaje,
    fecha: fechaConsulta,
    codigoUbicacion: alertaApi.codigo_ubicacion,
    salaCodigo: alertaApi.sala_codigo,
  };
}

// obtenerAlertas
// Devuelve una copia ([...]) de las alertas que hay en memoria.
export function obtenerAlertas(): Alerta[] {
  return [...alertas];
}

// cargarAlertas
// Pide TODAS las páginas de /api/alertas/ (vienen de a 9) y reemplaza la lista.
// Devuelve: '' si salió bien, o un mensaje de error para mostrar.
// Si falla por otra razón (ej: sin conexión), se deja la lista que había.
export async function cargarAlertas(): Promise<string> {
  try {
    const lista = await pedirTodasLasPaginas('/alertas/');
    const fechaConsulta = obtenerFechaActual();
    const nuevas: Alerta[] = [];
    for (const elemento of lista) {
      nuevas.push(convertirAlerta(elemento as AlertaApi, fechaConsulta));
    }
    alertas = nuevas;
    return '';
  } catch (error) {
    // 403: el rol no puede ver alertas (docente, CA-05.4). No es un error.
    if (error instanceof ErrorApi && error.estado === 403) {
      alertas = [];
      return '';
    }
    console.error('Error al cargar las alertas:', error);
    if (error instanceof Error) {
      return error.message;
    }
    return 'No se pudieron cargar las alertas.';
  }
}

// vaciarAlertas
// Deja la lista vacía. La usa App cuando el rol no puede ver alertas (docente),
// para no mostrarle las que quedaron en memoria de otra sesión.
export function vaciarAlertas(): void {
  alertas = [];
}
