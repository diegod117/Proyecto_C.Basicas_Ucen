// api.test.ts
// Tests de pedirApi (services/api.ts) con fetch simulado (EVA3, J10).
// No se llama al servidor de verdad: jest.fn() reemplaza a fetch y nosotros
// decidimos qué "responde". La URL sale del mock de config.ts
// (jest.mock en src/tests/configuracionJest.ts), porque Jest no entiende import.meta.env.
// Correr solo este test: npx jest api.test
// Cubre: EVA3, conexión front-back (J6) y testing (J10)

import { pedirApi, guardarToken, borrarToken, ErrorApi } from './api';

// crearRespuesta
// Recibe: el código HTTP y el texto que "responde" el servidor.
// Devuelve: un objeto con lo mínimo que pedirApi lee de una respuesta de fetch.
function crearRespuesta(estado: number, texto: string) {
  return {
    ok: estado >= 200 && estado < 300,
    status: estado,
    text: async () => texto,
  };
}

// Antes de cada test partimos sin sesión, para que un test no afecte al otro
beforeEach(() => {
  borrarToken();
});

describe('pedirApi', () => {
  test('arma la URL con VITE_API_URL y manda el token guardado', async () => {
    const fetchFalso = jest.fn().mockResolvedValue(crearRespuesta(200, '{"nombre": "Balanza"}'));
    global.fetch = fetchFalso;
    guardarToken('clave123');

    const datos = await pedirApi('/recursos/1/');

    // mock.calls[0] = los datos con que se llamó a fetch la primera vez
    const url = fetchFalso.mock.calls[0][0];
    const opciones = fetchFalso.mock.calls[0][1];
    expect(url).toBe('http://api-de-prueba/api/recursos/1/');
    expect(opciones.method).toBe('GET');
    expect(opciones.headers['Authorization']).toBe('Token clave123');
    expect(datos).toEqual({ nombre: 'Balanza' });
  });

  test('si Django responde un error, lanza ErrorApi con su mensaje', async () => {
    global.fetch = jest.fn().mockResolvedValue(
      crearRespuesta(403, '{"detail": "No tiene permiso para realizar esta acción."}'),
    );

    // rejects: esperamos que la promesa FALLE con ese error
    await expect(pedirApi('/usuarios/')).rejects.toThrow(
      'No tiene permiso para realizar esta acción.',
    );
    await expect(pedirApi('/usuarios/')).rejects.toBeInstanceOf(ErrorApi);
  });
});
