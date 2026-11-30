// adaptadorReserva.test.ts
// Tests del adaptador convertirReserva (services/adaptadorReserva.ts, EVA3 M4):
// verifica la conversión de snake_case de Django al tipo Reserva del front.
// Correr solo este test: npx jest adaptadorReserva
// Cubre: HU-03, RF-03, EVA3 testing (M4)

import type { ReservaApi } from '../types/Reserva';
import { convertirReserva } from './adaptadorReserva';

describe('adaptadorReserva', () => {
  test('convierte el JSON de Django al tipo Reserva y recorta las horas a HH:MM', () => {
    const reservaApi: ReservaApi = {
      id: 12,
      recurso: 3,
      docente_nombre: 'Prof. Ana Morales',
      fecha: '2026-10-15',
      hora_inicio: '10:00:00',
      hora_fin: '11:30:00',
      cantidad: 4,
      asignatura: 'Física I',
      sala_codigo: 'B302',
    };

    const resultado = convertirReserva(reservaApi);

    expect(resultado).toEqual({
      id: 12,
      recursoId: 3,
      docente: 'Prof. Ana Morales',
      fecha: '2026-10-15',
      horaInicio: '10:00',
      horaFin: '11:30',
      cantidad: 4,
      asignatura: 'Física I',
      sala: 'B302',
    });
  });
});
