// MensajeSinResultados.test.tsx
// Primer test de componente con React Testing Library (EVA3, J10).
// Revisa que el mensaje de "sin resultados" diga el texto de la línea base
// y que el botón avise a la página para limpiar los filtros.
// Correr solo este test: npx jest MensajeSinResultados
// Cubre: HU-01 (CA-01.4), EVA3 testing (J10)

import { render, screen, fireEvent } from '@testing-library/react';
import MensajeSinResultados from './MensajeSinResultados';

// describe agrupa los tests de un mismo componente
describe('MensajeSinResultados', () => {
  test('muestra el texto de CA-01.4', () => {
    // render dibuja el componente en el navegador de mentira (jsdom).
    // jest.fn() crea una función "espía": no hace nada, pero recuerda si la llamaron.
    render(<MensajeSinResultados onLimpiarFiltros={jest.fn()} />);

    // screen.getByText busca en la pantalla un elemento con ese texto
    // (si no lo encuentra, el test falla).
    expect(screen.getByText('No se encontraron recursos con esos filtros')).toBeInTheDocument();
  });

  test('al hacer clic en "Limpiar filtros" llama a onLimpiarFiltros', () => {
    const limpiarFiltros = jest.fn();
    render(<MensajeSinResultados onLimpiarFiltros={limpiarFiltros} />);

    // getByRole busca como lo haría una persona: "el botón que dice Limpiar filtros"
    const boton = screen.getByRole('button', { name: 'Limpiar filtros' });
    fireEvent.click(boton); // simula el clic

    expect(limpiarFiltros).toHaveBeenCalledTimes(1);
  });
});
