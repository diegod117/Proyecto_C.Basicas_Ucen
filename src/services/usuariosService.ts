// usuariosService.ts
// Servicio de los usuarios para la sección "Usuarios" de Configuración.
// Desde la EVA3 (J9) los usuarios están en Django: /api/usuarios/ (solo el
// encargado puede usarlo; los demás reciben 403).
// No se borra a nadie: se DESACTIVA. El nombre no se modifica (une al docente
// con sus reservas).
// Django no envía correos: al crear un usuario el front genera una contraseña
// al azar (utils/contrasenas.ts) y se la muestra una vez al encargado.
// Excepción a J8 (decisión de Johann): aquí los errores muestran el mensaje
// que manda el back (ErrorApi.message), no un mensaje genérico.
// Cubre: HU-15, RF-14 (CA-15.2 y CA-15.3), RNF-03, EVA3 J9

import { pedirApi, pedirTodasLasPaginas, ErrorApi } from './api';
import type { CambioUsuario, DatosNuevoUsuario, ResultadoAltaUsuario, Usuario } from '../types/Usuario';
import { listaRoles, normalizarCorreo, validarCambioUsuario, validarNuevoUsuario } from '../utils/usuarios';
import { crearContrasenaAlAzar } from '../utils/contrasenas';

// Forma de un usuario en el JSON de Django (UsuarioSerializer del back).
// Los nombres ya vienen en español porque el serializer los renombra
// (first_name → nombre, is_active → activo...). rol puede venir null si es un
// superusuario creado por consola, que no tiene Perfil.
interface UsuarioApi {
  id: number;
  nombre: string;
  correo: string;
  rol: string | null;
  activo: boolean;
}

// Copia en memoria de la lista. La llena cargarUsuarios(), que llama la
// sección "Usuarios" (solo la puede leer el encargado, por eso no se carga
// junto con los otros datos al iniciar sesión).
const listaUsuarios: Usuario[] = [];

// convertirUsuarioApi ("adaptador")
// Recibe: un usuario tal como lo manda el back (unknown = forma desconocida).
// Devuelve: el Usuario del front, o null si su rol no es uno de los tres.
function convertirUsuarioApi(datos: unknown): Usuario | null {
  const usuarioApi = datos as UsuarioApi;
  for (const rol of listaRoles) {
    if (rol === usuarioApi.rol) {
      return {
        id: usuarioApi.id,
        correo: usuarioApi.correo.toLowerCase(),
        nombre: usuarioApi.nombre,
        rol: rol,
        activo: usuarioApi.activo,
      };
    }
  }
  return null;
}

// mensajeDeError
// Recibe: lo que se atrapó en un catch. Devuelve: el texto para la pantalla.
// Si es un ErrorApi trae el mensaje del back (ej: "Ya existe un usuario...").
function mensajeDeError(error: unknown): string {
  if (error instanceof ErrorApi) {
    return error.message;
  }
  return 'Ocurrió un error inesperado.';
}

// ordenarLista: deja la lista ordenada por nombre
function ordenarLista(): void {
  listaUsuarios.sort(function (a, b) {
    return a.nombre.localeCompare(b.nombre);
  });
}

// buscarPorCorreo
// Recibe: un correo. Devuelve: el usuario de la memoria, o undefined.
function buscarPorCorreo(correo: string): Usuario | undefined {
  for (const usuario of listaUsuarios) {
    if (usuario.correo === correo) {
      return usuario;
    }
  }
  return undefined;
}

// cargarUsuarios: pide todos los usuarios al back (todas las páginas de 9)
// y llena la copia en memoria. Si falla (ej: 403), lanza el ErrorApi.
export async function cargarUsuarios(): Promise<void> {
  const usuarios = await pedirTodasLasPaginas('/usuarios/');
  listaUsuarios.splice(0, listaUsuarios.length);
  for (const datos of usuarios) {
    const usuario = convertirUsuarioApi(datos);
    if (usuario !== null) {
      listaUsuarios.push(usuario);
    } else {
      console.warn('Se omitió un usuario sin rol (¿superusuario sin Perfil?):', datos);
    }
  }
  ordenarLista();
}

// obtenerUsuarios: devuelve la lista completa (copia en memoria)
export function obtenerUsuarios(): Usuario[] {
  return listaUsuarios;
}

// agregarUsuario
// Recibe: lo que escribió el encargado (nombre, correo y rol).
// Devuelve: una Promise con { ok, mensaje, contrasena }. Si salió bien,
// "contrasena" es la contraseña generada, para mostrarla UNA vez.
// Pasos: validar en el front, generar la contraseña y hacer POST /usuarios/.
export async function agregarUsuario(datos: DatosNuevoUsuario): Promise<ResultadoAltaUsuario> {
  const error = validarNuevoUsuario(datos, listaUsuarios);
  if (error !== '') {
    return { ok: false, mensaje: error, contrasena: '' };
  }

  const contrasena = crearContrasenaAlAzar();
  let usuarioNuevo: Usuario | null = null;
  try {
    const respuesta = await pedirApi('/usuarios/', 'POST', {
      nombre: datos.nombre.trim(),
      correo: normalizarCorreo(datos.correo),
      rol: datos.rol,
      activo: true,
      contrasena: contrasena,
    });
    usuarioNuevo = convertirUsuarioApi(respuesta);
  } catch (errorGuardado) {
    console.error('Error al agregar el usuario:', errorGuardado);
    return { ok: false, mensaje: mensajeDeError(errorGuardado), contrasena: '' };
  }

  if (usuarioNuevo !== null) {
    listaUsuarios.push(usuarioNuevo);
    ordenarLista();
  }
  return { ok: true, mensaje: 'Usuario ' + datos.nombre.trim() + ' agregado.', contrasena: contrasena };
}

// modificarUsuario
// Recibe: el correo del usuario y el campo que cambia (su rol, o si queda activo).
// Devuelve: una Promise con '' si se guardó, o el mensaje de error.
// Antes de enviar revisa que siga habiendo un encargado activo. Después hace
// PATCH /usuarios/{id}/ solo con el campo que cambió y copia en la memoria
// lo que respondió el back.
export async function modificarUsuario(correo: string, cambio: CambioUsuario): Promise<string> {
  const usuario = buscarPorCorreo(correo);
  if (usuario === undefined || usuario.id === undefined) {
    return 'No se encontró al usuario.';
  }
  const rolNuevo = cambio.rol === undefined ? usuario.rol : cambio.rol;
  const activoNuevo = cambio.activo === undefined ? usuario.activo : cambio.activo;
  const error = validarCambioUsuario(listaUsuarios, correo, rolNuevo, activoNuevo);
  if (error !== '') {
    return error;
  }

  // Solo se envía el campo que cambió
  const campos: Record<string, string | boolean> = {};
  if (cambio.rol !== undefined) {
    campos.rol = cambio.rol;
  }
  if (cambio.activo !== undefined) {
    campos.activo = cambio.activo;
  }
  try {
    const respuesta = await pedirApi('/usuarios/' + usuario.id + '/', 'PATCH', campos);
    const guardado = convertirUsuarioApi(respuesta);
    if (guardado !== null) {
      usuario.rol = guardado.rol;
      usuario.activo = guardado.activo;
    }
  } catch (errorGuardado) {
    console.error('Error al modificar el usuario:', errorGuardado);
    return mensajeDeError(errorGuardado);
  }
  return '';
}

// generarContrasenaNueva
// Recibe: el correo del usuario. Devuelve: una Promise con { ok, mensaje,
// contrasena }. Genera otra contraseña al azar y la guarda con
// PATCH /usuarios/{id}/. La anterior deja de servir para iniciar sesión (si
// la persona ya tenía la sesión abierta, sigue conectada: el token no cambia).
// Sirve también para que el encargado cambie SU propia contraseña.
export async function generarContrasenaNueva(correo: string): Promise<ResultadoAltaUsuario> {
  const usuario = buscarPorCorreo(correo);
  if (usuario === undefined || usuario.id === undefined) {
    return { ok: false, mensaje: 'No se encontró al usuario.', contrasena: '' };
  }
  const contrasena = crearContrasenaAlAzar();
  try {
    await pedirApi('/usuarios/' + usuario.id + '/', 'PATCH', { contrasena: contrasena });
  } catch (error) {
    console.error('Error al generar la contraseña nueva:', error);
    // Si el back alcanzó a guardarla pero la respuesta se perdió, la nueva
    // contraseña no se ve en pantalla: la solución es generar otra.
    return {
      ok: false,
      mensaje: mensajeDeError(error) + ' Si no sabes si se cambió, vuelve a generar la contraseña.',
      contrasena: '',
    };
  }
  return { ok: true, mensaje: 'Contraseña nueva generada para ' + usuario.nombre + '.', contrasena: contrasena };
}
