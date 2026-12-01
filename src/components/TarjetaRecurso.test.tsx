// TarjetaRecurso.test.tsx
// Tests de la tarjeta del inventario con React Testing Library (EVA3):
// el botón "Editar" solo aparece si la página lo pide (encargado) y al
// presionarlo abre la edición SIN abrir también la ficha.
// Correr solo este test: npx jest TarjetaRecurso
// Cubre: HU-01, HU-02, RNF-03 (solo el encargado edita)

import { render, screen, fireEvent } from '@testing-library/react';
import type { Recurso } from '../types/Recurso';
import TarjetaRecurso from './TarjetaRecurso';

// La tarjeta resta las unidades en reserva ahora: sin reservas, es 0
jest.mock('../utils/estadoReserva', () => ({
  calcularUnidadesEnReservaAhora: () => 0,
}));

// textoCategoria usa configuracionService; con un texto fijo basta
jest.mock('../services/configuracionService', () => ({
  obtenerCategoriaPorClave: () => ({ clave: 'insumo', nombre: 'Insumo', usaStockMinimo: true }),
}));

const guantes: Recurso = {
  id: 3,
  nombre: 'Guantes de nitrilo',
  categoria: 'insumo',
  ubicacion: { torre: 'B', sala: '307', bodega: 'Bodega 1', mueble: 'Mueble 1', codigo: 'B307-B1-M1' },
  cantidades: { disponible: 10, en_uso: 0, danado: 0, en_mantencion: 0, dado_de_baja: 0 },
};

describe('TarjetaRecurso', () => {
  test('sin onEditar no muestra el botón "Editar"', () => {
    render(<TarjetaRecurso recurso={guantes} onSeleccionar={jest.fn()} />);

    expect(screen.queryByRole('button', { name: /Editar/ })).not.toBeInTheDocument();
  });

  test('"Editar" avisa el id y no abre la ficha', () => {
    const alSeleccionar = jest.fn();
    const alEditar = jest.fn();
    render(<TarjetaRecurso recurso={guantes} onSeleccionar={alSeleccionar} onEditar={alEditar} />);

    fireEvent.click(screen.getByRole('button', { name: 'Editar Guantes de nitrilo' }));

    expect(alEditar).toHaveBeenCalledWith(3);
    expect(alSeleccionar).not.toHaveBeenCalled();
  });

  test('un clic en el resto de la tarjeta abre la ficha', () => {
    const alSeleccionar = jest.fn();
    render(<TarjetaRecurso recurso={guantes} onSeleccionar={alSeleccionar} onEditar={jest.fn()} />);

    fireEvent.click(screen.getByText('Guantes de nitrilo'));

    expect(alSeleccionar).toHaveBeenCalledWith(3);
  });
});
