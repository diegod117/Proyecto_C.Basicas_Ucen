// api.ts
// Funciones para pedirle datos a la API de Django con fetch.
// TODOS los servicios (recursos, reservas, incidencias...) usan pedirApi:
// así el token, la URL y los mensajes de error se manejan en un solo lugar.
// También guarda el token del login en localStorage (el navegador lo
// recuerda aunque se cierre la pestaña).
// Cubre: EVA3, conexión front-back (J6)

import { URL_API } from './config';
import type { MetodoHttp, PaginaApi } from '../types/Api';
import { mensajeDeErrorApi } from '../utils/erroresApi';

// Nombre con que se guarda el token en localStorage
const CLAVE_TOKEN = 'sgil_token';

// ErrorApi
// Un Error normal, pero que además recuerda el código HTTP de la respuesta
// (400, 403, 404, 500...). Con 0 significa que ni siquiera hubo respuesta
// (servidor apagado o sin internet). Así un servicio puede revisar, por
// ejemplo, "si es 403, la sesión ya no sirve".
export class ErrorApi extends Error {
  estado: number;

  constructor(mensaje: string, estado: number) {
    super(mensaje); // llama al constructor de Error, que guarda el mensaje
    this.estado = estado;
  }
}

// guardarToken / leerToken / borrarToken
// Manejan el token que entrega POST /api/token/ al iniciar sesión.
export function guardarToken(token: string): void {
  localStorage.setItem(CLAVE_TOKEN, token);
}

// Devuelve el token guardado, o null si nadie ha iniciado sesión.
export function leerToken(): string | null {
  return localStorage.getItem(CLAVE_TOKEN);
}

export function borrarToken(): void {
  localStorage.removeItem(CLAVE_TOKEN);
}

// pedirApi
// Recibe: la ruta (ej: '/recursos/' o '/recursos/?page=2'), el método
// (GET si no se indica) y, si hace falta, el cuerpo a enviar (se manda como JSON).
// Devuelve: los datos que respondió el back (ya convertidos desde JSON), o
// null si la respuesta viene vacía (ej: 204 al borrar).
// Si algo falla, lanza un ErrorApi con un mensaje listo para mostrar.
// "unknown" significa "no sabemos qué forma tiene": cada servicio lo
// convierte después a su propio tipo (Recurso, Reserva...).
export async function pedirApi(
  ruta: string,
  metodo: MetodoHttp = 'GET',
  cuerpo?: unknown,
): Promise<unknown> {
  // Encabezados (headers): datos extra que viajan con la petición.
  const encabezados: Record<string, string> = { Accept: 'application/json' };

  // Si hay sesión, mandamos el token: así Django sabe quién pide los datos.
  const token = leerToken();
  if (token !== null) {
    encabezados['Authorization'] = 'Token ' + token;
  }

  let cuerpoTexto: string | undefined = undefined;
  if (cuerpo !== undefined) {
    encabezados['Content-Type'] = 'application/json';
    cuerpoTexto = JSON.stringify(cuerpo); // objeto → texto JSON
  }

  // fetch lanza un error SOLO si no hubo respuesta (servidor apagado,
  // sin internet o CORS mal configurado). Un 400 o 403 NO lanza error.
  let respuesta: Response;
  try {
    respuesta = await fetch(URL_API + ruta, {
      method: metodo,
      headers: encabezados,
      body: cuerpoTexto,
    });
  } catch {
    throw new ErrorApi('No se pudo conectar con el servidor. Revisa tu conexión.', 0);
  }

  // Leemos la respuesta como texto: si viene vacía (204), JSON.parse fallaría.
  const texto = await respuesta.text();
  let datos: unknown = null;
  if (texto !== '') {
    try {
      datos = JSON.parse(texto);
    } catch {
      datos = null; // no era JSON (por ejemplo, una página de error HTML)
    }
  }

  // respuesta.ok es true con los códigos 200 a 299
  if (!respuesta.ok) {
    throw new ErrorApi(mensajeDeErrorApi(datos, respuesta.status), respuesta.status);
  }

  return datos;
}

// pedirTodasLasPaginas
// Recibe: la ruta de un listado (ej: '/recursos/').
// Devuelve: TODOS los elementos, juntando las páginas del back (de 18 en 18).
// El front filtra y pagina en memoria, por eso necesita la lista completa.
export async function pedirTodasLasPaginas(ruta: string): Promise<unknown[]> {
  const todos: unknown[] = [];

  // La parte de la ruta antes del "?" (ej: '/recursos/'). Las páginas
  // siguientes solo cambian lo que va después del "?" (ej: '?page=2').
  let rutaBase = ruta;
  if (ruta.includes('?')) {
    rutaBase = ruta.slice(0, ruta.indexOf('?'));
  }

  let rutaActual: string | null = ruta;
  while (rutaActual !== null) {
    const respuesta = await pedirApi(rutaActual);

    // Si el endpoint no está paginado, el back manda la lista directo.
    if (Array.isArray(respuesta)) {
      return respuesta;
    }

    // "as" le dice a TypeScript: confía, esto tiene la forma de PaginaApi.
    const pagina = respuesta as PaginaApi;
    for (const elemento of pagina.results) {
      todos.push(elemento);
    }

    // "next" trae la dirección completa (http://servidor/api/recursos/?page=2).
    // Usamos solo lo que va desde el "?" para no depender de cómo el back
    // escribe su propia dirección (en Render podría venir con http y no https).
    if (pagina.next === null) {
      rutaActual = null;
    } else {
      rutaActual = rutaBase + pagina.next.slice(pagina.next.indexOf('?'));
    }
  }

  return todos;
}
