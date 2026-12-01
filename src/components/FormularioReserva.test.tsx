// FormularioReserva.test.tsx
// Tests de FormularioReserva con React Testing Library y fetch simulado (EVA3, M4):
// valida campos obligatorios, cálculo de disponibilidad y envío a POST /api/reservas/.
// Correr solo este test: npx jest FormularioReserva
// Cubre: HU-03, HU-07, HU-08, RNF-03, EVA3 testing (M4)

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import FormularioReserva from './FormularioReserva';
import { ContextoUsuario } from '../context/ContextoUsuario';
import type { Usuario } from '../types/Usuario';
import { vaciarReservas } from '../services/reservasService';

jest.mock('../services/recursosService', () => {
  const recursoPrueba = {
    id: 1,
    nombre: 'Multímetro Fluke 87V',
    categoria: 'instrumento',
    ubicacion: { torre: 'B', sala: '307', bodega: 'Bodega 1', mueble: 'Mueble 2', codigo: 'B307-B1-M2' },
    cantidades: { disponible: 5, en_uso: 0, danado: 0, en_mantencion: 0, dado_de_baja: 0 },
  };
  return {
    obtenerRecursos: () => [recursoPrueba],
    obtenerRecursoPorId: (id: number) => (id === 1 ? recursoPrueba : undefined),
  };
});

jest.mock('../services/configuracionService', () => ({
  obtenerSalas: () => [{ id: 2, codigo: 'B302' }, { id: 7, codigo: 'B307' }],
  // reservasService pide el id de la sala para enviarlo al back
  buscarIdSala: (codigo: string) => (codigo === 'B302' ? 2 : 7),
}));

const docentePrueba: Usuario = {
  correo: 'ana.morales@ucen.cl',
  nombre: 'Prof. Ana Morales',
  rol: 'docente',
  activo: true,
};

function renderizarFormulario(onReservaCreada = jest.fn()) {
  return render(
    <ContextoUsuario.Provider value={docentePrueba}>
      <FormularioReserva onReservaCreada={onReservaCreada} />
    </ContextoUsuario.Provider>,
  );
}

beforeEach(() => {
  vaciarReservas();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('FormularioReserva', () => {
  test('muestra error si se envía sin elegir recurso y no llama a fetch', () => {
    const fetchFalso = jest.fn();
    global.fetch = fetchFalso;

    renderizarFormulario();
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar reserva' }));

    expect(screen.getByText('Debe seleccionar un recurso de la lista.')).toBeInTheDocument();
    expect(fetchFalso).not.toHaveBeenCalled();
  });

  test('envía una reserva válida por fetch y avisa a la página', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-10-01T09:00:00'));

    const fetchFalso = jest.fn().mockResolvedValueOnce({
      ok: true,
      status: 201,
      text: async () =>
        JSON.stringify({
          id: 99,
          recurso: 1,
          docente: 'Prof. Ana Morales',
          fecha: '2026-10-08',
          hora_inicio: '10:00:00',
          hora_fin: '11:30:00',
          cantidad: 2,
          asignatura: 'Física I',
          sala: 'B302',
        }),
    });
    global.fetch = fetchFalso;

    const alCrear = jest.fn();
    renderizarFormulario(alCrear);

    // El recurso se busca escribiendo (sin tilde) y se elige con un clic
    fireEvent.change(screen.getByLabelText('Recurso *'), { target: { value: 'multimetro' } });
    fireEvent.click(screen.getByRole('button', { name: /Multímetro Fluke 87V/ }));
    fireEvent.change(screen.getByLabelText('Fecha *'), { target: { value: '2026-10-08' } });
    fireEvent.change(screen.getByLabelText('Hora inicio *'), { target: { value: '10:00' } });
    fireEvent.change(screen.getByLabelText('Hora fin *'), { target: { value: '11:30' } });

    expect(screen.getByText('✔ Disponibles en este horario: 5 unidad(es)')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Cantidad *'), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('Asignatura *'), { target: { value: 'Física I' } });
    fireEvent.change(screen.getByLabelText('Sala *'), { target: { value: 'B302' } });

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar reserva' }));

    await waitFor(() => expect(alCrear).toHaveBeenCalled());
    expect(fetchFalso).toHaveBeenCalledTimes(1);
    expect(fetchFalso.mock.calls[0][0]).toBe('http://api-de-prueba/api/reservas/');
    expect(fetchFalso.mock.calls[0][1].method).toBe('POST');
    expect(screen.getByText('¡Reserva registrada con éxito!')).toBeInTheDocument();
  });
});
