// Usuario.ts
// Define cómo es un usuario del sistema y qué roles puede tener.
// Lo usan el servicio de autenticación, App.tsx, el menú y la sección
// "Usuarios" de Configuración.
// Cubre: inicio de sesión con roles (sección 3.4 de requerimientos), base para RNF-03,
//        HU-15, RF-14 (usuarios con estado activo), EVA3 J9 (usuarios en Django)

// Tipo unión: un usuario solo puede tener uno de estos tres roles
// (los tres usuarios de la tabla 1.2 de requerimientos).
export type RolUsuario = 'encargado' | 'docente' | 'departamento';

// Datos de un usuario.
// Desde la EVA3 vienen del back (Django): GET /api/usuarios/yo/ para el que
// inició sesión (J7) y GET /api/usuarios/ para la lista de Configuración (J9).
export interface Usuario {
  // id de Django. Hace falta para modificar al usuario (PATCH /usuarios/{id}/).
  // Es opcional porque el login (authService) no lo necesita.
  id?: number;
  correo: string; // en minúsculas, es con lo que se inicia sesión
  nombre: string; // es la llave que une al docente con sus reservas: no se cambia
  rol: RolUsuario;
  // false = cuenta desactivada: no puede iniciar sesión (HU-15, CA-15.3)
  activo: boolean;
}

// Resultado de agregar un usuario o de generarle una contraseña nueva (HU-15).
// La contraseña se genera al azar en el front y se muestra UNA sola vez al
// encargado, para que se la entregue al usuario (Django no envía correos).
export interface ResultadoAltaUsuario {
  ok: boolean;
  mensaje: string; // qué pasó, listo para mostrar en pantalla
  contrasena: string; // la contraseña generada, o '' si algo falló
}

// Lo que se puede modificar de un usuario ya registrado (HU-15). El nombre NO,
// porque une al docente con sus reservas. Se indica solo el campo que cambia.
export interface CambioUsuario {
  rol?: RolUsuario;
  activo?: boolean;
}

// Lo que escribe el encargado en el formulario "Agregar usuario" (HU-15).
// El estado "activo" no se pide: un usuario nuevo siempre entra activo.
// La contraseña tampoco: la genera el front al azar (ver utils/contrasenas.ts).
export interface DatosNuevoUsuario {
  nombre: string;
  correo: string;
  rol: RolUsuario;
}
