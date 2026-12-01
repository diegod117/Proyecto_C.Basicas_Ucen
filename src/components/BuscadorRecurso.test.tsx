// BuscadorRecurso.test.tsx
// Tests del buscador de recursos con React Testing Library (EVA3): filtra la
// lista al escribir, avisa el recurso elegido y "Cambiar" lo borra.
// El componente no llama al back: recibe los recursos por props.
// Correr solo este test: npx jest BuscadorRecurso
// Cubre: HU-03 (elegir el recurso a reservar), HU-04 (recurso afectado)

import { render, screen, fireEvent } from '@testing-library/react';
import type { Recurso } from '../types/Recurso';
import BuscadorRecurso from './BuscadorRecurso';

const recursos: Recurso[] = [
  {
    id: 1,
    nombre: 'Multímetro Fluke 87V',
    categoria: 'instrumento',
    ubicacion: { torre: 'B', sala: '307', bodega: 'Bodega 1', mueble: 'Mueble 2', codigo: 'B307-B1-M2' },
    cantidades: { disponible: 5, en_uso: 0, danado: 0, en_mantencion: 0, dado_de_baja: 0 },
  },
  {
    id: 2,
    nombre: 'Termómetro digital',
    categoria: 'instrumento',
    ubicacion: { torre: 'C', sala: '210', bodega: 'Bodega 1', mueble: 'Mueble 1', codigo: 'C210-B1-M1' },
    cantidades: { disponible: 3, en_uso: 0, danado: 0, en_mantencion: 0, dado_de_baja: 0 },
  },
];

describe('BuscadorRecurso', () => {
  test('al escribir solo deja los recursos que coinciden', () => {
    render(<BuscadorRecurso idCampo="campo" recursos={recursos} recursoId="" onCambiar={jest.fn()} />);

    // Sin escribir se ven todos, con su sala y cuántos hay disponibles
    expect(screen.getByRole('button', { name: /Multímetro/ })).toBeInTheDocument();
    expect(screen.getByText('C210-B1-M1 · 3 disponible(s)')).toBeInTheDocument();

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'termometro' } });

    expect(screen.queryByRole('button', { name: /Multímetro/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Termómetro digital/ })).toBeInTheDocument();
  });

  test('sin coincidencias muestra un aviso', () => {
    render(<BuscadorRecurso idCampo="campo" recursos={recursos} recursoId="" onCambiar={jest.fn()} />);

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'osciloscopio' } });

    expect(screen.getByText('Ningún recurso coincide con "osciloscopio".')).toBeInTheDocument();
  });

  test('al hacer clic en un resultado avisa su id', () => {
    const alCambiar = jest.fn();
    render(<BuscadorRecurso idCampo="campo" recursos={recursos} recursoId="" onCambiar={alCambiar} />);

    fireEvent.click(screen.getByRole('button', { name: /Termómetro digital/ }));

    expect(alCambiar).toHaveBeenCalledWith('2');
  });

  test('con un recurso elegido lo muestra, y "Cambiar" lo borra', () => {
    const alCambiar = jest.fn();
    render(<BuscadorRecurso idCampo="campo" recursos={recursos} recursoId="1" onCambiar={alCambiar} />);

    expect(screen.getByDisplayValue('Multímetro Fluke 87V (B307-B1-M2)')).toBeInTheDocument();
    // Ya no se ve la lista de resultados
    expect(screen.queryByRole('button', { name: /Termómetro/ })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cambiar' }));

    expect(alCambiar).toHaveBeenCalledWith('');
  });
});
