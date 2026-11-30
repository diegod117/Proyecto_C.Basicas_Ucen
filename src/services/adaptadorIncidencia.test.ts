// adaptadorIncidencia.test.ts
// Tests de convertirIncidencia (services/adaptadorIncidencia.ts): pasa una
// incidencia del JSON de Django (snake_case) al tipo Incidencia del front (EVA3, D4).
// Es una función pura: no usa fetch, así que no hace falta simular nada.
// Correr solo este test: npx jest adaptadorIncidencia
// Cubre: HU-04, HU-10, RF-05, CA-12.4, EVA3 testing (D4)

import type { IncidenciaApi } from '../types/Incidencia';
import { convertirIncidencia } from './adaptadorIncidencia';

// crearIncidenciaApi
// Devuelve una incidencia completa como la manda Django (con unidad y docente).
function crearIncidenciaApi(): IncidenciaApi {
  return {
    id: 1,
    recurso: 1,
    recurso_nombre: 'Multímetro Fluke 87V',
    unidad_numero: 'FLK-0001',
    descripcion: 'Punta de prueba rota',
    docente_presente_nombre: 'Prof. Ana Morales',
    hay_afectados: true,
    detalle_afectados: 'Un estudiante con un corte leve',
    estado: 'pendiente',
    fecha: '2026-10-01T11:25:00-03:00',
    registrada_por_nombre: 'Pedro Soto',
  };
}

describe('convertirIncidencia', () => {
  test('convierte el JSON de Django al tipo Incidencia', () => {
    const incidencia = convertirIncidencia(crearIncidenciaApi());

    // Los nombres cambian a los del front y la fecha queda "AAAA-MM-DD HH:MM"
    expect(incidencia).toEqual({
      id: 1,
      recursoId: 1,
      recursoNombre: 'Multímetro Fluke 87V',
      unidad: 'FLK-0001',
      fecha: '2026-10-01 11:25',
      docentePresente: 'Prof. Ana Morales',
      descripcion: 'Punta de prueba rota',
      hayPersonasAfectadas: true,
      detalleAfectacion: 'Un estudiante con un corte leve',
      registradaPor: 'Pedro Soto',
      estado: 'pendiente',
    });
  });

  test('los datos vacíos de Django quedan como undefined o texto vacío', () => {
    // Django manda '' o null cuando un dato opcional no existe
    const incidenciaApi = crearIncidenciaApi();
    incidenciaApi.unidad_numero = '';
    incidenciaApi.docente_presente_nombre = null;
    incidenciaApi.hay_afectados = false;
    incidenciaApi.detalle_afectados = '';

    const incidencia = convertirIncidencia(incidenciaApi);

    // toBeUndefined: el campo opcional no se llenó (en el tipo lleva "?")
    expect(incidencia.unidad).toBeUndefined();
    expect(incidencia.detalleAfectacion).toBeUndefined();
    expect(incidencia.docentePresente).toBe('');
    expect(incidencia.hayPersonasAfectadas).toBe(false);
  });
});
