// fechas.test.ts
// Tests de las funciones de fechas (utils/fechas.ts) (EVA3, D5).
// obtenerFechaActual y obtenerFechaHoy leen la hora del computador: para que
// el test dé siempre lo mismo, se congela el reloj de Jest en una fecha fija
// (jest.useFakeTimers + jest.setSystemTime) y después se devuelve el real.
// Correr solo este test: npx jest fechas
// Cubre: HU-10 (fecha automática), HU-03, CA-03.3 (fecha de hoy), EVA3 testing (D5)

import { obtenerFechaActual, obtenerFechaHoy, formatearFechaApi } from './fechas';

describe('fechas', () => {
  afterEach(() => {
    // Devolvemos el reloj de verdad después de cada test
    jest.useRealTimers();
  });

  test('obtenerFechaActual arma AAAA-MM-DD HH:MM con ceros', () => {
    // 5 de marzo de 2026 a las 08:07 (el mes parte en 0: 2 = marzo).
    // Se elige un mes, un día, una hora y unos minutos de un dígito para
    // revisar que se agregue el cero a la izquierda.
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 2, 5, 8, 7));

    expect(obtenerFechaActual()).toBe('2026-03-05 08:07');
  });

  test('obtenerFechaHoy devuelve solo la fecha', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 2, 5, 8, 7));

    expect(obtenerFechaHoy()).toBe('2026-03-05');
  });

  test('formatearFechaApi deja AAAA-MM-DD HH:MM', () => {
    // Django manda la fecha con la zona horaria (-03:00) y a veces con
    // fracciones de segundo: en los dos casos queda igual
    expect(formatearFechaApi('2026-10-01T11:25:00-03:00')).toBe('2026-10-01 11:25');
    expect(formatearFechaApi('2026-10-01T11:25:00.123456-03:00')).toBe('2026-10-01 11:25');
  });
});
