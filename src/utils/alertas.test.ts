// alertas.test.ts
// Test de textoTipoAlerta (utils/alertas.ts): el texto que se muestra en
// pantalla para cada tipo de alerta (EVA3, D4).
// Es una función "pura": recibe un valor y devuelve otro, sin pedir datos a
// nadie, así que no hace falta simular nada.
// Correr solo este test: npx jest utils/alertas.test
// Cubre: HU-05 (panel de alertas), RF-04, EVA3 testing (D4)

import { textoTipoAlerta } from './alertas';

describe('textoTipoAlerta', () => {
  test('devuelve el texto de cada tipo de alerta', () => {
    // toBe compara que el valor sea exactamente ese texto (con tildes)
    expect(textoTipoAlerta('mantencion')).toBe('Mantención');
    expect(textoTipoAlerta('reparacion')).toBe('Reparación');
    expect(textoTipoAlerta('reposicion')).toBe('Reposición');
  });
});
