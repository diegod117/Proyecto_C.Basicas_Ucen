// FormularioAjusteCantidades.test.tsx
// Tests del formulario "Cantidades reales" de la página Editar (EVA3), con
// React Testing Library. El servicio se simula con jest.mock: el test no
// llama al back y nosotros decidimos qué responde.
// Correr solo este test: npx jest FormularioAjusteCantidades
// Cubre: HU-06 (el ajuste queda en el historial), RF-01

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import type { Recurso } from '../types/Recurso';
import { ajustarCantidades } from '../services/movimientosService';
import FormularioAjusteCantidades from './FormularioAjusteCantidades';

jest.mock('../services/movimientosService', () => ({
  ajustarCantidades: jest.fn(),
}));

// Después de guardar, el formulario lee el recurso actualizado: aquí no hace falta
jest.mock('../services/recursosService', () => ({
  obtenerRecursoPorId: () => undefined,
}));

// textoEstado usa configuracionService; lo reemplazamos por textos fijos
jest.mock('../utils/inventario', () => ({
  textoEstado: (estado: string) => {
    const textos: Record<string, string> = {
      disponible: 'Disponible',
      en_uso: 'En uso',
      danado: 'Dañado',
      en_mantencion: 'En mantención',
      dado_de_baja: 'Dado de baja',
    };
    return textos[estado];
  },
}));

const ajustarFalso = ajustarCantidades as jest.Mock;

const guantes: Recurso = {
  id: 3,
  nombre: 'Guantes de nitrilo',
  categoria: 'insumo',
  ubicacion: { torre: 'B', sala: '307', bodega: 'Bodega 1', mueble: 'Mueble 1', codigo: 'B307-B1-M1' },
  cantidades: { disponible: 10, en_uso: 0, danado: 0, en_mantencion: 0, dado_de_baja: 0 },
};

beforeEach(() => {
  ajustarFalso.mockReset();
  ajustarFalso.mockResolvedValue(true);
});

describe('FormularioAjusteCantidades', () => {
  test('parte con las cantidades de hoy y muestra el total nuevo al escribir', () => {
    render(<FormularioAjusteCantidades recurso={guantes} onGuardado={jest.fn()} />);

    expect(screen.getByLabelText(/Disponible/)).toHaveValue(10);

    fireEvent.change(screen.getByLabelText(/Disponible/), { target: { value: '8' } });
    fireEvent.change(screen.getByLabelText(/Dañado/), { target: { value: '1' } });

    expect(screen.getByText('9')).toBeInTheDocument(); // Total: 9 (hoy 10)
  });

  test('sin motivo avisa y no guarda', () => {
    render(<FormularioAjusteCantidades recurso={guantes} onGuardado={jest.fn()} />);

    fireEvent.change(screen.getByLabelText(/Disponible/), { target: { value: '8' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar ajuste' }));

    expect(screen.getByText(/Escribe el motivo del ajuste/)).toBeInTheDocument();
    expect(ajustarFalso).not.toHaveBeenCalled();
  });

  test('con datos válidos manda las 5 cantidades y el motivo, y avisa a la página', async () => {
    const alGuardar = jest.fn();
    render(<FormularioAjusteCantidades recurso={guantes} onGuardado={alGuardar} />);

    fireEvent.change(screen.getByLabelText(/Disponible/), { target: { value: '8' } });
    fireEvent.change(screen.getByLabelText(/Dañado/), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText('Motivo del ajuste'), { target: { value: 'Conteo de diciembre' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar ajuste' }));

    await waitFor(() => expect(alGuardar).toHaveBeenCalled());
    expect(ajustarFalso).toHaveBeenCalledWith(
      3,
      { disponible: 8, en_uso: 0, danado: 1, en_mantencion: 0, dado_de_baja: 0 },
      'Conteo de diciembre',
    );
    expect(screen.getByText(/Ajuste guardado/)).toBeInTheDocument();
  });
});
