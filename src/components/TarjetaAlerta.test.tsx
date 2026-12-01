// TarjetaAlerta.test.tsx
// Test del componente TarjetaAlerta con React Testing Library (EVA3, D4).
// Revisa que la tarjeta muestre el tipo, el mensaje, la fecha y la ubicación
// que manda Django, que tenga el color (la clase CSS) de su tipo y que
// presionarla lleve a la ficha del recurso.
// TarjetaAlerta usa <Link>, que necesita un router: en el test va dentro de
// MemoryRouter (un router que guarda la URL en memoria, sin navegador).
// Correr solo este test: npx jest TarjetaAlerta
// Cubre: HU-05 (panel de alertas), CA-05.2, HU-02, EVA3 testing (D4)

import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { Alerta } from '../types/Alerta';
import TarjetaAlerta from './TarjetaAlerta';

// Alerta de prueba. El mensaje NO dice "Reposición": así, si el test encuentra
// esa palabra, es porque la tarjeta muestra bien el tipo (y no el mensaje).
const alertaPrueba: Alerta = {
  id: 'alerta-7-reposicion',
  recursoId: 7,
  tipo: 'reposicion',
  mensaje: 'Guantes de nitrilo tiene 3 unidades disponibles.',
  fecha: '2026-11-29 10:30',
  codigoUbicacion: 'B307-B1-M2',
  salaCodigo: 'B307',
};

describe('TarjetaAlerta', () => {
  test('muestra el tipo, el mensaje, la fecha y la ubicación', () => {
    render(
      <MemoryRouter>
        <TarjetaAlerta alerta={alertaPrueba} />
      </MemoryRouter>,
    );

    // /Reposición/ es una expresión regular: busca el texto aunque tenga el ícono delante
    expect(screen.getByText(/Reposición/)).toBeInTheDocument();
    expect(screen.getByText('Guantes de nitrilo tiene 3 unidades disponibles.')).toBeInTheDocument();
    expect(screen.getByText('2026-11-29 10:30')).toBeInTheDocument();
    expect(screen.getByText('B307-B1-M2')).toBeInTheDocument();
    expect(screen.getByText(/Sala B307/)).toBeInTheDocument();
    // <article> tiene el rol "article"; su clase le da el color de reposición
    expect(screen.getByRole('article')).toHaveClass('tarjeta-alerta-reposicion');
  });

  test('es un enlace a la ficha del recurso de la alerta', () => {
    render(
      <MemoryRouter>
        <TarjetaAlerta alerta={alertaPrueba} />
      </MemoryRouter>,
    );

    // recursoId es 7, así que debe llevar a /inventario/7
    expect(screen.getByRole('link')).toHaveAttribute('href', '/inventario/7');
  });
});
