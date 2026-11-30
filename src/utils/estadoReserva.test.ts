// estadoReserva.test.ts
// Tests de utils/estadoReserva.ts con reloj congelado (EVA3, M4):
// comprueba cuándo una reserva está programada, en curso o realizada.
// Correr solo este test: npx jest estadoReserva.test
// Cubre: RF-03 (estado de reservas según la hora), HU-07, EVA3 testing (M4)

import type { Reserva } from '../types/Reserva';
import { obtenerEstadoReserva, textoEstadoReserva } from './estadoReserva';

function crearReserva(fecha: string, horaInicio: string, horaFin: string): Reserva {
  return {
    id: 1,
    recursoId: 1,
    docente: 'Prof. Ana Morales',
    fecha,
    horaInicio,
    horaFin,
    cantidad: 2,
    asignatura: 'Física I',
    sala: 'B302',
  };
}

describe('estadoReserva', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  test('obtenerEstadoReserva distingue programada, en_curso y realizada', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-10-12T10:30:00'));

    expect(obtenerEstadoReserva(crearReserva('2026-10-12', '12:00', '13:30'))).toBe('programada');
    expect(obtenerEstadoReserva(crearReserva('2026-10-12', '10:00', '11:30'))).toBe('en_curso');
    expect(obtenerEstadoReserva(crearReserva('2026-10-12', '08:00', '09:30'))).toBe('realizada');
  });

  test('textoEstadoReserva devuelve el texto legible de cada estado', () => {
    expect(textoEstadoReserva('programada')).toBe('Programada');
    expect(textoEstadoReserva('en_curso')).toBe('En curso');
    expect(textoEstadoReserva('realizada')).toBe('Realizada');
  });
});
