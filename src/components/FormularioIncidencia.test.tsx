// FormularioIncidencia.test.tsx
// Tests del formulario de incidencias con React Testing Library (EVA3, D4):
// la regla de "afectados sin detalle", el envío al servicio y el error de Django.
// Los servicios se simulan con jest.mock: así el test no llama al back ni a
// Firebase, y nosotros decidimos qué responden.
// Correr solo este test: npx jest FormularioIncidencia
// Cubre: HU-04 (formulario de incidencia), RF-05, CA-04.4, HU-10, EVA3 testing (D4)

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import FormularioIncidencia from './FormularioIncidencia';
import { agregarIncidencia, cargarDocentes } from '../services/incidenciasService';

// jest.mock reemplaza el archivo por lo que devuelve la función. Jest sube estas
// líneas al principio del archivo, por eso los datos se escriben adentro.
// Un recurso sin "unidades": así CampoUnidadIncidencia no dibuja nada.
jest.mock('../services/recursosService', () => {
  const recursoPrueba = {
    id: 1,
    nombre: 'Multímetro Fluke 87V',
    categoria: 'instrumento',
    ubicacion: { torre: 'B', sala: '307', bodega: 'Bodega 1', mueble: 'Mueble 2', codigo: 'B307-B1-M2' },
    cantidades: { disponible: 1, en_uso: 0, danado: 0, en_mantencion: 0, dado_de_baja: 0 },
  };
  return {
    obtenerRecursos: () => [recursoPrueba],
    obtenerRecursoPorId: (id: number) => {
      if (id === 1) {
        return recursoPrueba;
      }
      return undefined;
    },
  };
});

// El servicio de incidencias: dos funciones "espía" que configuramos en cada test
jest.mock('../services/incidenciasService', () => ({
  agregarIncidencia: jest.fn(),
  cargarDocentes: jest.fn(),
}));

// CampoUnidadIncidencia importa utils/inventario, que a su vez carga Firebase.
// Lo reemplazamos para que el test no lo necesite.
jest.mock('../utils/inventario', () => ({
  textoEstado: (estado: string) => estado,
}));

// "as jest.Mock" le dice a TypeScript que estas funciones son las simuladas
const agregarFalso = agregarIncidencia as jest.Mock;
const cargarDocentesFalso = cargarDocentes as jest.Mock;

beforeEach(() => {
  agregarFalso.mockReset();
  cargarDocentesFalso.mockReset();
  cargarDocentesFalso.mockResolvedValue([{ id: 2, nombre: 'Prof. Ana Morales' }]);
  agregarFalso.mockResolvedValue({});
});

// llenarFormulario
// Elige el recurso y el docente y escribe la descripción, como lo haría el encargado.
// Primero espera que llegue la lista de docentes (CampoDocentePresente la pide con useEffect).
async function llenarFormulario() {
  await screen.findByRole('option', { name: 'Prof. Ana Morales' });
  fireEvent.change(screen.getByLabelText('Recurso afectado'), { target: { value: 'fluke' } });
  fireEvent.click(screen.getByRole('button', { name: /Multímetro Fluke 87V/ }));
  fireEvent.change(screen.getByLabelText('Docente presente'), { target: { value: '2' } });
  fireEvent.change(screen.getByLabelText('Descripción'), { target: { value: 'Se rompió la punta de prueba' } });
}

describe('FormularioIncidencia', () => {
  test('si hay afectados y falta el detalle, avisa y no registra', async () => {
    render(<FormularioIncidencia onIncidenciaRegistrada={jest.fn()} />);
    await llenarFormulario();

    fireEvent.click(screen.getByLabelText('¿Hubo personas afectadas?'));
    fireEvent.click(screen.getByRole('button', { name: 'Registrar incidencia' }));

    expect(screen.getByText('Debe describir cómo fueron afectadas las personas.')).toBeInTheDocument();
    expect(agregarFalso).not.toHaveBeenCalled();
    // CA-04.4: lo que ya se escribió no se pierde
    expect(screen.getByLabelText('Descripción')).toHaveValue('Se rompió la punta de prueba');
  });

  test('con los datos completos llama al servicio y avisa a la página', async () => {
    const alRegistrar = jest.fn();
    render(<FormularioIncidencia onIncidenciaRegistrada={alRegistrar} />);
    await llenarFormulario();

    fireEvent.click(screen.getByRole('button', { name: 'Registrar incidencia' }));

    // waitFor repite la comprobación hasta que se cumpla (el guardado es async)
    await waitFor(() => expect(alRegistrar).toHaveBeenCalled());
    expect(agregarFalso).toHaveBeenCalledWith({
      recursoId: 1,
      unidad: undefined,
      docentePresenteId: 2,
      descripcion: 'Se rompió la punta de prueba',
      hayPersonasAfectadas: false,
      detalleAfectacion: undefined,
    });
    // El botón vuelve a decir "Registrar incidencia" cuando termina de guardar
    await screen.findByRole('button', { name: 'Registrar incidencia' });
  });

  test('si Django rechaza los datos, muestra su mensaje', async () => {
    // El formulario escribe el error en la consola: lo silenciamos en este test
    const consolaError = jest.spyOn(console, 'error').mockImplementation(() => {});
    agregarFalso.mockRejectedValue(new Error('detalle_afectados: Debe especificar el detalle de las personas afectadas.'));
    const alRegistrar = jest.fn();
    render(<FormularioIncidencia onIncidenciaRegistrada={alRegistrar} />);
    await llenarFormulario();

    fireEvent.click(screen.getByRole('button', { name: 'Registrar incidencia' }));

    expect(
      await screen.findByText('detalle_afectados: Debe especificar el detalle de las personas afectadas.'),
    ).toBeInTheDocument();
    expect(alRegistrar).not.toHaveBeenCalled();
    await screen.findByRole('button', { name: 'Registrar incidencia' });
    consolaError.mockRestore();
  });
});
