// authService.ts
// Servicio de inicio y cierre de sesión contra la API de Django (EVA3).
//   1. POST /api/token/ con el correo y la contraseña → Django entrega un token.
//   2. El token se guarda en localStorage (ver api.ts) y viaja en cada petición.
//   3. GET /api/usuarios/yo/ → nombre, rol y si la cuenta está activa.
// Cerrar sesión es borrar el token del navegador.
// Las páginas y componentes usan este servicio, nunca la API directo.
// Cubre: inicio de sesión con roles (sección 3.4 de requerimientos), RNF-03,
//        HU-15 (CA-15.3: un usuario desactivado no entra), EVA3 (J7)

import { pedirApi, guardarToken, leerToken, borrarToken, ErrorApi } from './api';
import type { Usuario, RolUsuario } from '../types/Usuario';

// Lo que responde POST /api/token/
interface RespuestaToken {
  token: string;
}

// Lo que responde GET /api/usuarios/yo/ (los nombres ya vienen en español
// porque el serializer de Django los renombra: first_name → nombre, etc.)
interface UsuarioApi {
  nombre: string;
  correo: string;
  rol: RolUsuario;
  activo: boolean;
}

// Tipo de la función que App le pasa a escucharSesion
type FuncionCambioSesion = (usuario: Usuario | null, mensaje: string) => void;

// Funciones que quieren enterarse cuando alguien entra o sale (hoy solo App).
// Con Firebase esto lo hacía onAuthStateChanged; ahora lo hacemos nosotros:
// iniciarSesion y cerrarSesion llaman a avisarCambio.
let funcionesQueEscuchan: FuncionCambioSesion[] = [];

// avisarCambio
// Recibe el usuario (o null) y el mensaje. Se los pasa a cada función que escucha.
function avisarCambio(usuario: Usuario | null, mensaje: string): void {
  for (const funcion of funcionesQueEscuchan) {
    funcion(usuario, mensaje);
  }
}

// convertirUsuario (adaptador)
// Recibe: el JSON de /api/usuarios/yo/. Devuelve: el Usuario que usa el front.
// Así, si el back cambia un nombre de campo, solo se arregla aquí.
function convertirUsuario(datos: unknown): Usuario {
  const usuarioApi = datos as UsuarioApi;
  return {
    correo: usuarioApi.correo.toLowerCase(),
    nombre: usuarioApi.nombre,
    rol: usuarioApi.rol,
    activo: usuarioApi.activo,
  };
}

// leerUsuarioConectado
// No recibe nada (el token ya está guardado). Devuelve: el usuario dueño del token.
// Si falla, lanza el ErrorApi de pedirApi.
async function leerUsuarioConectado(): Promise<Usuario> {
  const datos = await pedirApi('/usuarios/yo/');
  return convertirUsuario(datos);
}

// iniciarSesion
// Recibe el correo y la contraseña que escribió el usuario.
// Devuelve '' si todo salió bien, o el mensaje de error para mostrar.
// "async": tiene que esperar las respuestas del servidor (Promise = el
// resultado llega después; "await" lo espera).
async function iniciarSesion(correo: string, contrasena: string): Promise<string> {
  // 1. Pedir el token. En Django el "username" es el correo, en minúsculas.
  let respuesta: RespuestaToken;
  try {
    const datos = await pedirApi('/token/', 'POST', {
      username: correo.toLowerCase(),
      password: contrasena,
    });
    respuesta = datos as RespuestaToken;
  } catch (error) {
    // Django responde 400 si el correo o la contraseña están mal, y también si
    // la cuenta está desactivada (HU-15, CA-15.3): no entrega token a esas cuentas.
    if (error instanceof ErrorApi && error.estado === 400) {
      return 'Correo o contraseña incorrectos, o la cuenta está desactivada.';
    }
    if (error instanceof ErrorApi) {
      return error.message;
    }
    return 'No se pudo iniciar sesión.';
  }

  // 2. Guardar el token y preguntar quién es (rol).
  guardarToken(respuesta.token);
  try {
    const usuario = await leerUsuarioConectado();
    // 3. Avisarle a App: cambia sola a la pantalla del inventario.
    avisarCambio(usuario, '');
    return '';
  } catch (error) {
    // Sin rol no se puede usar la app: se descarta el token.
    borrarToken();
    if (error instanceof ErrorApi) {
      return error.message;
    }
    return 'No se pudo leer tu cuenta.';
  }
}

// cerrarSesion
// No recibe ni devuelve nada. Borra el token del navegador y avisa a App,
// que vuelve a mostrar el login.
function cerrarSesion(): void {
  borrarToken();
  avisarCambio(null, '');
}

// escucharSesion
// Recibe una función que se ejecutará CADA VEZ que la sesión cambie (al abrir
// la página con un token guardado, al iniciar sesión y al cerrarla). Esa
// función recibe el usuario (o null) y, si no pudo entrar, el mensaje de por qué.
// Devuelve otra función que sirve para dejar de escuchar (la usa el useEffect de App).
function escucharSesion(alCambiar: FuncionCambioSesion): () => void {
  funcionesQueEscuchan.push(alCambiar);

  // Al abrir la página: si quedó un token guardado, revisamos que siga sirviendo.
  revisarTokenGuardado(alCambiar);

  return () => {
    // filter crea una lista nueva SIN esta función
    funcionesQueEscuchan = funcionesQueEscuchan.filter((funcion) => funcion !== alCambiar);
  };
}

// revisarTokenGuardado
// Recibe la función de escucharSesion. Le avisa si hay alguien conectado o no.
async function revisarTokenGuardado(alCambiar: FuncionCambioSesion): Promise<void> {
  if (leerToken() === null) {
    alCambiar(null, '');
    return;
  }

  // try/catch: si algo falla, la app no puede quedar en "Cargando..."
  try {
    const usuario = await leerUsuarioConectado();
    alCambiar(usuario, '');
  } catch (error) {
    if (error instanceof ErrorApi && error.estado === 0) {
      // Sin conexión: el token puede seguir siendo bueno, no se borra.
      alCambiar(null, error.message);
    } else {
      // 401 o 403: el token ya no sirve (por ejemplo, la cuenta se desactivó).
      borrarToken();
      alCambiar(null, 'Tu sesión terminó. Vuelve a iniciar sesión.');
    }
  }
}

export { iniciarSesion, cerrarSesion, escucharSesion };
