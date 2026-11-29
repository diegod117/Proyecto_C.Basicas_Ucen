// erroresApi.test.ts
// Tests de mensajeDeErrorApi (utils/erroresApi.ts): cómo se muestra cada forma
// de error que manda Django. EVA3 (J9).
// Correr solo este test: npx jest erroresApi
// Cubre: EVA3, conexión front-back, HU-16 (errores por fila de la importación)

import { mensajeDeErrorApi } from './erroresApi';

describe('mensajeDeErrorApi', () => {
  test('usa el "detail" de Django', () => {
    expect(mensajeDeErrorApi({ detail: 'No tiene permiso.' }, 403)).toBe('No tiene permiso.');
  });

  test('junta los errores por campo', () => {
    const texto = mensajeDeErrorApi({ nombre: ['Este campo es requerido.'], non_field_errors: ['Revisa.'] }, 400);
    expect(texto).toBe('nombre: Este campo es requerido. Revisa.');
  });

  test('muestra los errores por fila de la importación del Excel', () => {
    const texto = mensajeDeErrorApi({
      detail: 'No se guardó ningún recurso.',
      errores: [
        { fila: 9, errores: { nombre: ['Este campo no puede estar en blanco.'] } },
        { fila: 12, errores: { unidades: ['El número "x-1" está repetido en este recurso.'] } },
      ],
    }, 400);
    expect(texto).toBe(
      'No se guardó ningún recurso. Fila 9: nombre: Este campo no puede estar en blanco. ' +
      'Fila 12: unidades: El número "x-1" está repetido en este recurso.',
    );
  });

  test('sin mensaje del back, usa uno según el código', () => {
    expect(mensajeDeErrorApi(null, 500)).toBe('El servidor tuvo un error. Intenta de nuevo en unos minutos.');
  });
});
