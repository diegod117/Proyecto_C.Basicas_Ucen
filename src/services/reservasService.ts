// reservasService.ts
// Servicio de reservas: es el ÚNICO lugar desde donde las páginas y componentes
// leen y modifican las reservas de recursos del laboratorio.
// Desde la EVA3 (M3) se conecta a la API de Django (/api/reservas/ y
// /api/disponibilidad/) usando pedirApi y pedirTodasLasPaginas.
// Cubre: HU-03 (crear reserva), HU-07 (disponibilidad), RF-03 (gestionar y
// cancelar reservas) y RNF-03 (el docente solo ve sus propias reservas)

import type { Reserva, ReservaApi, DisponibilidadApi } from '../types/Reserva';
import type { Usuario } from '../types/Usuario';
import { puedeVerTodasLasReservas } from '../utils/permisos';
import { pedirApi, pedirTodasLasPaginas } from './api';
import { convertirReserva } from './adaptadorReserva';
import { buscarIdSala } from './configuracionService';

// Copia en memoria de las reservas que entrega Django.
// Parte vacía y se llena al llamar a cargarReservas() al iniciar sesión.
let listaReservas: Reserva[] = [];

// obtenerReservas
// Recibe: nada.
// Devuelve: una copia de la lista completa de reservas en memoria.
export function obtenerReservas(): Reserva[] {
  return [...listaReservas];
}

// vaciarReservas
// Recibe: nada.
// Devuelve: nada. Deja la lista en memoria vacía (útil en tests).
export function vaciarReservas(): void {
  listaReservas = [];
}

// obtenerReservasVisibles (RNF-03)
// Recibe: el usuario conectado.
// Devuelve: las reservas que ese usuario puede ver.
//   - Encargado y departamento: todas.
//   - Docente: solo las que están a su nombre ("Mis reservas").
export function obtenerReservasVisibles(usuario: Usuario): Reserva[] {
  if (puedeVerTodasLasReservas(usuario.rol)) {
    return [...listaReservas];
  }

  const reservasDelDocente: Reserva[] = [];
  for (const reserva of listaReservas) {
    if (reserva.docente === usuario.nombre) {
      reservasDelDocente.push(reserva);
    }
  }
  return reservasDelDocente;
}

// cargarReservas
// Recibe: nada.
// Devuelve: nada. Pide todas las páginas de /api/reservas/ y reemplaza
// la lista en memoria. Descarta reservas marcadas como canceladas.
export async function cargarReservas(): Promise<void> {
  const lista = await pedirTodasLasPaginas('/reservas/');
  const nuevas: Reserva[] = [];

  for (const elemento of lista) {
    const reservaApi = elemento as ReservaApi;
    if (reservaApi.cancelada === true || reservaApi.estado === 'cancelada') {
      continue;
    }
    nuevas.push(convertirReserva(reservaApi));
  }

  listaReservas = nuevas;
}

// consultarDisponibilidad (HU-07, EVA3 M3)
// Recibe: el id del recurso, fecha ("AAAA-MM-DD") y horario ("HH:MM").
// Devuelve: la cantidad de unidades disponibles que calcula el back.
export async function consultarDisponibilidad(
  recursoId: number,
  fecha: string,
  horaInicio: string,
  horaFin: string,
): Promise<number> {
  const ruta =
    '/disponibilidad/?recurso=' +
    recursoId +
    '&fecha=' +
    encodeURIComponent(fecha) +
    '&hora_inicio=' +
    encodeURIComponent(horaInicio) +
    '&hora_fin=' +
    encodeURIComponent(horaFin);

  const respuesta = (await pedirApi(ruta)) as DisponibilidadApi;
  if (respuesta.disponibles !== undefined) {
    return respuesta.disponibles;
  }
  if (respuesta.disponible !== undefined) {
    return respuesta.disponible;
  }
  return 0;
}

// agregarReserva (HU-03)
// Recibe: los datos de una reserva nueva sin su id.
// Devuelve: nada. Envía POST /api/reservas/ y agrega la reserva creada en memoria.
// El docente no se envía: el back pone al usuario conectado (perform_create).
export async function agregarReserva(reservaSinId: Omit<Reserva, 'id'>): Promise<void> {
  // El front guarda la sala por su código ("B206"), pero el back pide su id.
  // Si no hay sala elegida (o no existe), se manda null: la sala es opcional.
  let idSala: number | null = null;
  if (reservaSinId.sala !== '') {
    const idEncontrado = buscarIdSala(reservaSinId.sala);
    if (idEncontrado !== undefined) {
      idSala = idEncontrado;
    }
  }

  const respuesta = await pedirApi('/reservas/', 'POST', {
    recurso: reservaSinId.recursoId,
    fecha: reservaSinId.fecha,
    hora_inicio: reservaSinId.horaInicio,
    hora_fin: reservaSinId.horaFin,
    cantidad: reservaSinId.cantidad,
    asignatura: reservaSinId.asignatura,
    sala: idSala,
  });

  if (respuesta !== null && typeof respuesta === 'object') {
    listaReservas.push(convertirReserva(respuesta as ReservaApi));
  }
}

// cancelarReserva (RF-03)
// Recibe: el ID de la reserva a cancelar.
// Devuelve: true si Django confirmó el PATCH y se quitó de memoria, o false si falló.
export async function cancelarReserva(id: number): Promise<boolean> {
  try {
    await pedirApi('/reservas/' + id + '/', 'PATCH', { cancelada: true });
  } catch (error) {
    console.error('Error al cancelar reserva en la API:', error);
    return false;
  }

  for (let i = 0; i < listaReservas.length; i++) {
    if (listaReservas[i].id === id) {
      listaReservas.splice(i, 1);
      return true;
    }
  }
  return true;
}
