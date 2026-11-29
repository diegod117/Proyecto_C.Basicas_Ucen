// cargaDatos.ts
// Descarga TODOS los datos al iniciar sesión. Desde la EVA3 vienen de la API
// de Django; solo las reservas siguen en Firestore hasta que se conecten (M3).
// Cada servicio tiene su propia función para cargar (cargarRecursos,
// cargarHistorial...). Este archivo solo las llama una tras otra, así
// App.tsx no tiene que conocer cada servicio por separado.
// Cubre: RNF-06 (los datos se guardan en el back y no se pierden), EVA3 (J8)
//
// Cuando se agregue la carga de otro servicio (historial, incidencias,
// reservas), se suma aquí con un "await" más. Avisar al grupo antes.

import { cargarRecursos } from './recursosService';
import { cargarHistorial } from './historialService';
import { cargarIncidencias } from './incidenciasService';
import { cargarReservas } from './reservasService';
import { cargarConfiguracion } from './configuracionService';

// La carga que está en curso, o null si no hay ninguna.
// En modo desarrollo (npm run dev), React ejecuta los useEffect DOS veces
// seguidas para ayudar a encontrar errores. Sin esto, la carga correría dos
// veces al mismo tiempo y le pediría todo dos veces al back.
let cargaEnCurso: Promise<string> | null = null;

// cargarTodosLosDatos
// No recibe nada.
// Devuelve: '' (texto vacío) si se cargó todo bien, o un mensaje de error.
// Si ya hay una carga en curso, devuelve ESA misma promesa en vez de
// empezar otra: los dos que la pidieron reciben el mismo resultado.
export async function cargarTodosLosDatos(): Promise<string> {
  if (cargaEnCurso === null) {
    cargaEnCurso = cargarUnaVez();
  }
  const resultado = await cargaEnCurso;
  // Terminó: la próxima vez (por ejemplo, "Reintentar") se carga de nuevo
  cargaEnCurso = null;
  return resultado;
}

// cargarUnaVez
// Hace la carga de verdad, servicio por servicio.
// Devuelve: '' si se cargó todo bien, o un mensaje de error.
// Usa try/catch: si cualquiera de las cargas falla, el código salta al catch.
async function cargarUnaVez(): Promise<string> {
  try {
    await cargarConfiguracion();
    await cargarRecursos();
    await cargarHistorial();
    await cargarIncidencias();
  } catch (error) {
    // console.error muestra el error técnico en la consola del navegador
    // (F12), para poder revisarlo. Al usuario le mostramos un mensaje simple.
    console.error('Error al cargar los datos desde el back:', error);
    return 'No se pudieron cargar los datos del inventario. Revisa tu conexión a internet.';
  }

  // TEMPORAL (EVA3): las reservas todavía se leen de Firestore, y desde J7 ya
  // no hay sesión de Firebase, así que esa lectura puede fallar. Para que el
  // resto de la app funcione, ese error solo se avisa en la consola.
  // Se quita cuando reservasService use la API (M3).
  try {
    await cargarReservas();
  } catch (error) {
    console.error('No se pudieron cargar las reservas (todavía usan Firestore):', error);
  }
  return '';
}
