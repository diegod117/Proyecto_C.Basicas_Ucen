// alertasService.test.ts
// Tests del servicio de alertas (services/alertasService.ts) con fetch simulado (EVA3, D4).
// Igual que en api.test.ts, jest.fn() reemplaza a fetch y nosotros decidimos
// qué "responde" Django. La URL sale del mock de config.ts (src/tests/configuracionJest.ts).
// Correr solo este test: npx jest alertasService
// Cubre: HU-05 (panel y contador de alertas), RF-04, CA-05.1, CA-05.4, CA-09.4, EVA3 testing (D4)

import type { AlertaApi } from '../types/Alerta';
import { convertirAlerta, cargarAlertas, obtenerAlertas, vaciarAlertas } from './alertasService';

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

// crearAlertaApi
// Recibe: el id del recurso y el tipo. Devuelve una alerta como la manda Django.
function crearAlertaApi(recursoId: number, tipo: 'mantencion' | 'reparacion' | 'reposicion'): AlertaApi {
  return {
    tipo: tipo,
    recurso_id: recursoId,
    recurso_nombre: 'Recurso ' + recursoId,
    sala_codigo: 'B307',
    codigo_ubicacion: 'B307-B1-M2',
    mensaje: 'Mensaje de prueba del recurso ' + recursoId,
  };
}

// crearPagina
// Recibe: las alertas de la página y el link a la siguiente (null si es la última).
// Devuelve: el texto JSON de una página de DRF ({count, next, previous, results}).
function crearPagina(alertas: AlertaApi[], siguiente: string | null): string {
  return JSON.stringify({ count: 3, next: siguiente, previous: null, results: alertas });
}

// La lista de alertas vive en memoria dentro del servicio y se comparte entre
// los tests de este archivo: la vaciamos antes de cada uno.
beforeEach(() => {
  vaciarAlertas();
});

describe('alertasService', () => {
  test('convertirAlerta arma el id y copia mensaje, ubicación y sala', () => {
    const alerta = convertirAlerta(crearAlertaApi(7, 'reposicion'), '2026-11-29 10:30');

    // toEqual compara todo el objeto, campo por campo
    expect(alerta).toEqual({
      id: 'alerta-7-reposicion',
      recursoId: 7,
      tipo: 'reposicion',
      mensaje: 'Mensaje de prueba del recurso 7',
      fecha: '2026-11-29 10:30',
      codigoUbicacion: 'B307-B1-M2',
      salaCodigo: 'B307',
    });
  });

  test('cargarAlertas junta todas las páginas y reemplaza la lista', async () => {
    // mockResolvedValueOnce: cada llamada a fetch responde lo siguiente de la fila
    const fetchFalso = jest.fn()
      .mockResolvedValueOnce(crearRespuesta(200, crearPagina(
        [crearAlertaApi(1, 'reparacion'), crearAlertaApi(1, 'mantencion')],
        'http://127.0.0.1:8000/api/alertas/?page=2',
      )))
      .mockResolvedValueOnce(crearRespuesta(200, crearPagina([crearAlertaApi(7, 'reposicion')], null)))
      .mockResolvedValueOnce(crearRespuesta(200, crearPagina(
        [crearAlertaApi(1, 'reparacion'), crearAlertaApi(1, 'mantencion')],
        'http://127.0.0.1:8000/api/alertas/?page=2',
      )))
      .mockResolvedValueOnce(crearRespuesta(200, crearPagina([crearAlertaApi(7, 'reposicion')], null)));
    global.fetch = fetchFalso;

    const error = await cargarAlertas();

    expect(error).toBe('');
    // La segunda página se pide con la URL de la API de prueba, no con la de "next"
    expect(fetchFalso.mock.calls[1][0]).toBe('http://api-de-prueba/api/alertas/?page=2');
    expect(obtenerAlertas().length).toBe(3);

    // Al cargar otra vez, la lista se reemplaza: siguen siendo 3, no 6
    await cargarAlertas();
    expect(obtenerAlertas().length).toBe(3);
  });

  test('con 403 (docente) no es error y deja la lista vacía', async () => {
    // Primero se carga una alerta con éxito...
    global.fetch = jest.fn().mockResolvedValueOnce(
      crearRespuesta(200, crearPagina([crearAlertaApi(7, 'reposicion')], null)),
    );
    await cargarAlertas();
    expect(obtenerAlertas().length).toBe(1);

    // ...y después Django responde 403, como al docente (CA-05.4)
    global.fetch = jest.fn().mockResolvedValueOnce(
      crearRespuesta(403, '{"detail": "Esta sección es solo para el encargado de laboratorio y el departamento."}'),
    );
    const error = await cargarAlertas();

    expect(error).toBe('');
    expect(obtenerAlertas()).toEqual([]);
  });
});
