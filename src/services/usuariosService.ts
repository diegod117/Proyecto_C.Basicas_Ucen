// usuariosService.ts
// Servicio de los usuarios de la sección "Usuarios" de Configuración. Desde la
// EVA3 (J9) los lee y los guarda en la API de Django (/api/usuarios/), que
// solo el encargado puede usar (el back responde 403 a los demás roles).
// No se borra a nadie: se DESACTIVA (Django ya no lo deja iniciar sesión).
// El nombre no se modifica (une al docente con sus reservas).
// Antes Firebase mandaba un correo para crear la contraseña; el back no manda
// correos, así que se genera una contraseña inicial y el encargado la ve UNA vez.
// Cubre: HU-15, RF-14 (CA-15.2 a CA-15.4), RNF-03

import { pedirApi, pedirTodasLasPaginas } from './api';
import type {
  CambioUsuario,
  DatosNuevoUsuario,
  ResultadoAltaUsuario,
  RolUsuario,
  Usuario,
} from '../types/Usuario';
import { normalizarCorreo, validarCambioUsuario, validarNuevoUsuario } from '../utils/usuarios';
import { crearContrasenaTemporal } from '../utils/contrasenas';

// Lo que manda Django por cada usuario (el serializer ya usa nombres en español)
interface UsuarioApi {
  id: number;
  nombre: string;
  correo: string;
  rol: RolUsuario;
  activo: boolean;
}

// Copia en memoria. La llena cargarUsuarios(), que llama la sección "Usuarios"
// (solo el encargado puede leer la lista, por eso no se carga con los otros datos).
const listaUsuarios: Usuario[] = [];

// convertirUsuario (adaptador)
// Recibe: un usuario como lo manda Django. Devuelve: el Usuario del front.
function convertirUsuario(usuarioApi: UsuarioApi): Usuario {
  return {
    id: usuarioApi.id,
    correo: usuarioApi.correo.toLowerCase(),
    nombre: usuarioApi.nombre,
    rol: usuarioApi.rol,
    activo: usuarioApi.activo,
  };
}

// ordenarLista: deja la lista ordenada por nombre
function ordenarLista(): void {
  listaUsuarios.sort(function (a, b) {
    return a.nombre.localeCompare(b.nombre);
  });
}

// buscarUsuario: devuelve el usuario con ese correo, o undefined
function buscarUsuario(correo: string): Usuario | undefined {
  for (const usuario of listaUsuarios) {
    if (usuario.correo === correo) {
      return usuario;
    }
  }
  return undefined;
}

// cargarUsuarios: pide todas las páginas de /api/usuarios/ y llena la copia
// en memoria. Si falla, lanza el error (la sección muestra "No se pudieron cargar").
export async function cargarUsuarios(): Promise<void> {
  const lista = await pedirTodasLasPaginas('/usuarios/');
  listaUsuarios.splice(0, listaUsuarios.length);
  for (const elemento of lista) {
    listaUsuarios.push(convertirUsuario(elemento as UsuarioApi));
  }
  ordenarLista();
}

// obtenerUsuarios: devuelve la lista completa (copia en memoria)
export function obtenerUsuarios(): Usuario[] {
  return listaUsuarios;
}

// agregarUsuario
// Recibe: lo que escribió el encargado (nombre, correo y rol).
// Devuelve: una Promise con { ok, mensaje }. Si se guardó, el mensaje trae la
// contraseña inicial para que el encargado se la entregue (no se vuelve a mostrar).
// Django revisa otra vez que el correo no se repita (CA-15.2).
export async function agregarUsuario(datos: DatosNuevoUsuario): Promise<ResultadoAltaUsuario> {
  const error = validarNuevoUsuario(datos, listaUsuarios);
  if (error !== '') {
    return { ok: false, mensaje: error };
  }

  const contrasena = crearContrasenaTemporal();
  let respuesta: unknown;
  try {
    respuesta = await pedirApi('/usuarios/', 'POST', {
      nombre: datos.nombre.trim(),
      correo: normalizarCorreo(datos.correo),
      rol: datos.rol,
      contrasena: contrasena,
    });
  } catch (errorGuardado) {
    console.error('Error al agregar el usuario:', errorGuardado);
    return { ok: false, mensaje: (errorGuardado as Error).message };
  }

  const usuarioNuevo = convertirUsuario(respuesta as UsuarioApi);
  listaUsuarios.push(usuarioNuevo);
  ordenarLista();
  return {
    ok: true,
    mensaje: 'Usuario ' + usuarioNuevo.nombre + ' agregado. Su contraseña inicial es: ' + contrasena +
      ' (entrégasela; no se volverá a mostrar).',
  };
}

// modificarUsuario
// Recibe: el correo del usuario y el campo que cambia (su rol, o si queda activo).
// Devuelve: una Promise con '' si se guardó, o el mensaje de error.
// Antes de guardar revisa que siga habiendo un encargado activo
// (validarCambioUsuario); Django lo vuelve a revisar.
export async function modificarUsuario(correo: string, cambio: CambioUsuario): Promise<string> {
  const usuario = buscarUsuario(correo);
  if (usuario === undefined || usuario.id === undefined) {
    return 'No se encontró al usuario.';
  }
  let rolNuevo = usuario.rol;
  if (cambio.rol !== undefined) {
    rolNuevo = cambio.rol;
  }
  let activoNuevo = usuario.activo;
  if (cambio.activo !== undefined) {
    activoNuevo = cambio.activo;
  }
  const error = validarCambioUsuario(listaUsuarios, correo, rolNuevo, activoNuevo);
  if (error !== '') {
    return error;
  }

  // PATCH manda solo los campos que cambian
  try {
    await pedirApi('/usuarios/' + usuario.id + '/', 'PATCH', { rol: rolNuevo, activo: activoNuevo });
  } catch (errorGuardado) {
    console.error('Error al modificar el usuario:', errorGuardado);
    return (errorGuardado as Error).message;
  }
  usuario.rol = rolNuevo;
  usuario.activo = activoNuevo;
  return '';
}

// generarContrasenaNueva
// Recibe: el correo del usuario. Devuelve: { ok, mensaje }; si se guardó, el
// mensaje trae la contraseña nueva. Reemplaza al "Reenviar acceso" de Firebase:
// sirve cuando alguien olvidó su contraseña o no alcanzó a anotar la inicial.
export async function generarContrasenaNueva(correo: string): Promise<ResultadoAltaUsuario> {
  const usuario = buscarUsuario(correo);
  if (usuario === undefined || usuario.id === undefined) {
    return { ok: false, mensaje: 'No se encontró al usuario.' };
  }
  const contrasena = crearContrasenaTemporal();
  try {
    await pedirApi('/usuarios/' + usuario.id + '/', 'PATCH', { contrasena: contrasena });
  } catch (errorGuardado) {
    console.error('Error al cambiar la contraseña:', errorGuardado);
    return { ok: false, mensaje: (errorGuardado as Error).message };
  }
  return {
    ok: true,
    mensaje: 'Nueva contraseña de ' + usuario.nombre + ': ' + contrasena +
      ' (entrégasela; no se volverá a mostrar).',
  };
}
