// adaptadorReserva.ts
// Convierte una reserva del JSON de Django (snake_case) al tipo Reserva
// del front. Va aparte del servicio para que reservasService.ts sea corto
// y para poder probar la conversión sola en M4 (sin usar fetch).
// Cubre: HU-03, RF-03, EVA3 (M3, adaptadores del plan-eva3)

import type { Reserva, ReservaApi } from '../types/Reserva';

// convertirReserva
// Recibe: una reserva como la manda Django.
// Devuelve: la misma reserva con los nombres y formatos del front.
// Django manda las horas como "HH:MM:SS" (TimeField), así que tomamos
// los primeros 5 caracteres ("HH:MM") para que coincida con <input type="time">.
export function convertirReserva(reservaApi: ReservaApi): Reserva {
  let nombreDocente = '';
  if (reservaApi.docente_nombre !== undefined) {
    nombreDocente = reservaApi.docente_nombre;
  } else if (reservaApi.docente !== undefined) {
    nombreDocente = reservaApi.docente;
  }

  let codigoSala = '';
  if (reservaApi.sala_codigo !== undefined) {
    codigoSala = reservaApi.sala_codigo;
  } else if (reservaApi.sala !== undefined) {
    codigoSala = reservaApi.sala;
  }

  return {
    id: reservaApi.id,
    recursoId: reservaApi.recurso,
    docente: nombreDocente,
    fecha: reservaApi.fecha,
    horaInicio: reservaApi.hora_inicio.slice(0, 5),
    horaFin: reservaApi.hora_fin.slice(0, 5),
    cantidad: reservaApi.cantidad,
    asignatura: reservaApi.asignatura,
    sala: codigoSala,
  };
}
