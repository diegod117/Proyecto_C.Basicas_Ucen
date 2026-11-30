// contrasenas.test.ts
// Tests de crearContrasenaTemporal (utils/contrasenas.ts), EVA3 (J9).
// Correr solo este test: npx jest contrasenas
// Cubre: HU-15

import { crearContrasenaTemporal } from './contrasenas';

describe('crearContrasenaTemporal', () => {
  test('tiene 14 caracteres y mezcla minúsculas, mayúsculas y números', () => {
    const contrasena = crearContrasenaTemporal();
    expect(contrasena.length).toBe(14);
    expect(contrasena).toMatch(/[a-z]/);
    expect(contrasena).toMatch(/[A-Z]/);
    expect(contrasena).toMatch(/[0-9]/);
  });

  test('cada vez sale una distinta', () => {
    expect(crearContrasenaTemporal()).not.toBe(crearContrasenaTemporal());
  });
});
