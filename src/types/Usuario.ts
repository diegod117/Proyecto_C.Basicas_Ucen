// Usuario.ts
// Define cómo es un usuario del sistema y qué roles puede tener.
// Lo usan el servicio de autenticación, App.tsx y el menú.
// Cubre: inicio de sesión con roles (sección 3.4 de requerimientos), base para RNF-03,
//        HU-15, RF-14 (usuarios guardados en el back, con estado activo)

// Tipo unión: un usuario solo puede tener uno de estos tres roles
// (los tres usuarios de la tabla 1.2 de requerimientos).
export type RolUsuario = 'encargado' | 'docente' | 'departamento';

// Datos del usuario que inició sesión.
// Desde la EVA3 vienen de Django: GET /api/usuarios/yo/ (J7, el conectado) y
// GET /api/usuarios/ (J9, la lista de Configuración).
export interface Usuario {
  // id de Django: el back lo pide para cambiar el rol o desactivar (J9). Es
  // opcional porque el usuario conectado (/yo/) se usa sin él.
  id?: number;
  correo: string; // en minúsculas: con él se inicia sesión
  nombre: string; // es la llave que une al docente con sus reservas: no se cambia
  rol: RolUsuario;
  // false = cuenta desactivada: no puede iniciar sesión (HU-15, CA-15.3)
  activo: boolean;
}

// Resultado de agregar un usuario desde Configuración (HU-15, CA-15.2)
export interface ResultadoAltaUsuario {
  ok: boolean;
  mensaje: string; // qué pasó, listo para mostrar en pantalla
}

// Lo que se puede modificar de un usuario ya registrado (HU-15). El nombre NO,
// porque une al docente con sus reservas. Se indica solo el campo que cambia.
export interface CambioUsuario {
  rol?: RolUsuario;
  activo?: boolean;
}

// Lo que escribe el encargado en el formulario "Agregar usuario" (HU-15).
// El estado "activo" no se pide: un usuario nuevo siempre entra activo.
export interface DatosNuevoUsuario {
  nombre: string;
  correo: string;
  rol: RolUsuario;
}
