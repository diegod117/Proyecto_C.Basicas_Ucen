// disponibilidad.test.ts
// Tests de las funciones puras de utils/disponibilidad.ts (EVA3, M4):
// validación de campos obligatorios del formulario y detección de cruces de horario.
// Correr solo este test: npx jest disponibilidad.test
// Cubre: HU-03 (validación de reserva), HU-07 (cruces de horario), EVA3 testing (M4)

import { validarCamposReserva, seCruzanHorarios } from './disponibilidad';

// disponibilidad.ts importa recursosService y configuracionService (que aún
// cargan Firebase). Los simulamos para que el test no dependa de Firebase.
jest.mock('../services/recursosService', () => ({
  obtenerRecursoPorId: () => undefined,
}));

jest.mock('../services/configuracionService', () => ({
  obtenerSalas: () => [],
}));

describe('disponibilidad', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  test('validarCamposReserva avisa si la hora de fin no es posterior al inicio', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-10-01T09:00:00'));

    const error = validarCamposReserva('1', '2026-10-08', '11:30', '10:00', 2, 'Física I', 'B302');

    expect(error).toBe('La hora de fin debe ser posterior a la hora de inicio.');
  });

  test('validarCamposReserva devuelve vacío cuando todos los datos son válidos', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-10-01T09:00:00'));

    const error = validarCamposReserva('1', '2026-10-08', '10:00', '11:30', 2, 'Física I', 'B302');

    expect(error).toBe('');
  });

  test('seCruzanHorarios detecta solapamiento el mismo día y descarta días distintos', () => {
    // Mismo día y se superponen (10:00-11:30 con 11:00-12:30)
    expect(seCruzanHorarios('2026-10-08', '10:00', '11:30', '2026-10-08', '11:00', '12:30')).toBe(true);
    // Mismo día pero uno termina justo cuando empieza el otro
    expect(seCruzanHorarios('2026-10-08', '10:00', '11:30', '2026-10-08', '11:30', '13:00')).toBe(false);
    // Días distintos: no chocan aunque tengan la misma hora
    expect(seCruzanHorarios('2026-10-08', '10:00', '11:30', '2026-10-09', '10:00', '11:30')).toBe(false);
  });
});
