// reservasService.test.ts
// Tests de services/reservasService.ts con fetch simulado (EVA3, M4):
// prueba cargarReservas (paginado), consultarDisponibilidad, agregarReserva y cancelarReserva.
// Correr solo este test: npx jest reservasService
// Cubre: HU-03, HU-07, RF-03, EVA3 testing (M4)

import type { ReservaApi } from '../types/Reserva';
import {
  cargarReservas,
  consultarDisponibilidad,
  agregarReserva,
  cancelarReserva,
  obtenerReservas,
  vaciarReservas,
} from './reservasService';

// La sala se elige por código ("B302") y el back pide su id: simulamos la
// lista de salas de Configuración con B302 = id 7.
jest.mock('./configuracionService', () => ({
  buscarIdSala: (codigo: string) => (codigo === 'B302' ? 7 : undefined),
}));

function crearRespuesta(estado: number, texto: string) {
  return {
    ok: estado >= 200 && estado < 300,
    status: estado,
    text: async () => texto,
  };
}

function crearReservaApi(id: number, cancelada = false): ReservaApi {
  return {
    id,
    recurso: 1,
    docente: 'Prof. Ana Morales',
    fecha: '2026-10-20',
    hora_inicio: '10:00:00',
    hora_fin: '11:30:00',
    cantidad: 2,
    asignatura: 'Física I',
    sala: 'B302',
    cancelada,
  };
}

beforeEach(() => {
  vaciarReservas();
});

describe('reservasService', () => {
  test('cargarReservas junta todas las páginas y omite reservas canceladas', async () => {
    const fetchFalso = jest.fn()
      .mockResolvedValueOnce(
        crearRespuesta(
          200,
          JSON.stringify({
            count: 3,
            next: 'http://127.0.0.1:8000/api/reservas/?page=2',
            previous: null,
            results: [crearReservaApi(1), crearReservaApi(2, true)],
          }),
        ),
      )
      .mockResolvedValueOnce(
        crearRespuesta(
          200,
          JSON.stringify({
            count: 3,
            next: null,
            previous: null,
            results: [crearReservaApi(3)],
          }),
        ),
      );
    global.fetch = fetchFalso;

    await cargarReservas();

    expect(fetchFalso.mock.calls[1][0]).toBe('http://api-de-prueba/api/reservas/?page=2');
    expect(obtenerReservas().length).toBe(2);
    expect(obtenerReservas()[0].id).toBe(1);
    expect(obtenerReservas()[1].id).toBe(3);
  });

  test('consultarDisponibilidad consulta /api/disponibilidad/ y devuelve las unidades libres', async () => {
    const fetchFalso = jest.fn().mockResolvedValueOnce(
      crearRespuesta(200, JSON.stringify({ disponibles: 5 })),
    );
    global.fetch = fetchFalso;

    const libres = await consultarDisponibilidad(1, '2026-10-20', '10:00', '11:30');

    expect(libres).toBe(5);
    expect(fetchFalso.mock.calls[0][0]).toBe(
      'http://api-de-prueba/api/disponibilidad/?recurso=1&fecha=2026-10-20&hora_inicio=10%3A00&hora_fin=11%3A30',
    );
  });

  test('agregarReserva envía POST en snake_case y cancelarReserva envía PATCH', async () => {
    const fetchFalso = jest.fn()
      .mockResolvedValueOnce(crearRespuesta(201, JSON.stringify(crearReservaApi(10))))
      .mockResolvedValueOnce(crearRespuesta(200, JSON.stringify({ ...crearReservaApi(10), cancelada: true })));
    global.fetch = fetchFalso;

    await agregarReserva({
      recursoId: 1,
      docente: 'Prof. Ana Morales',
      fecha: '2026-10-20',
      horaInicio: '10:00',
      horaFin: '11:30',
      cantidad: 2,
      asignatura: 'Física I',
      sala: 'B302',
    });

    expect(obtenerReservas().length).toBe(1);
    expect(fetchFalso.mock.calls[0][1].method).toBe('POST');
    // Se manda el id de la sala (no "B302") y no el docente (lo pone el back)
    const cuerpo = JSON.parse(fetchFalso.mock.calls[0][1].body);
    expect(cuerpo.sala).toBe(7);
    expect(cuerpo.docente).toBeUndefined();

    const cancelada = await cancelarReserva(10);

    expect(cancelada).toBe(true);
    expect(fetchFalso.mock.calls[1][0]).toBe('http://api-de-prueba/api/reservas/10/');
    expect(fetchFalso.mock.calls[1][1].method).toBe('PATCH');
    expect(obtenerReservas()).toEqual([]);
  });
});
