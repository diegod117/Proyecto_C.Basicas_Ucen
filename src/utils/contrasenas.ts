// contrasenas.ts
// Genera las contraseñas al azar de los usuarios. Django no envía correos,
// así que al crear un usuario (o al apretar "Generar contraseña nueva") el
// front inventa una contraseña y se la muestra UNA sola vez al encargado,
// para que se la entregue a la persona.
// Cubre: HU-15, RF-14 (CA-15.2, con el cambio decidido por Johann en J9)

// Letras y números que NO se confunden al dictarlos o leerlos: no están
// 0 y O, ni 1, l e I.
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const NUMEROS = '23456789';
const TODOS = LETRAS + NUMEROS;

// Cuántos caracteres se sacan del alfabeto completo (después se agregan 2 más)
const CARACTERES_AL_AZAR = 10;

// crearContrasenaAlAzar
// No recibe nada. Devuelve una contraseña de 12 caracteres.
// Por qué crypto.getRandomValues y no Math.random: los números de Math.random
// se pueden predecir, así que no sirven para contraseñas. crypto da números
// al azar seguros y viene en todos los navegadores (y en Node).
// Cumple los validadores de Django (settings.py del back):
//   - mínimo 8 caracteres: tiene 12;
//   - que no sea común: 12 caracteres al azar no están en su lista;
//   - que no sea solo números: al final se agrega siempre una letra.
// Sobre el "%": el número al azar va de 0 a 4.294.967.295 y se divide por el
// largo del alfabeto, que no cabe exacto en ese rango. Por eso los primeros
// caracteres salen un poquito más seguido que los otros (una diferencia de
// más o menos 1 en 75 millones). Para estas contraseñas no importa.
export function crearContrasenaAlAzar(): string {
  // Uint32Array = lista de números enteros positivos de 32 bits.
  // getRandomValues la llena con números al azar.
  const azar = new Uint32Array(CARACTERES_AL_AZAR + 2);
  crypto.getRandomValues(azar);

  let contrasena = '';
  for (let i = 0; i < CARACTERES_AL_AZAR; i++) {
    contrasena = contrasena + TODOS[azar[i] % TODOS.length];
  }
  // Una letra y un número al final: así nunca queda solo con números
  contrasena = contrasena + LETRAS[azar[CARACTERES_AL_AZAR] % LETRAS.length];
  contrasena = contrasena + NUMEROS[azar[CARACTERES_AL_AZAR + 1] % NUMEROS.length];
  return contrasena;
}

// armarPreguntaContrasenaNueva
// Recibe: el correo del usuario y si es el mismo encargado conectado.
// Devuelve: el texto que se muestra en window.confirm antes de generar otra
// contraseña. La anterior deja de servir para INICIAR sesión, pero quien ya
// tenía la sesión abierta sigue conectado (el token del back no cambia).
export function armarPreguntaContrasenaNueva(correo: string, esPropia: boolean): string {
  let pregunta = '¿Generar una contraseña nueva para ' + correo + '? La actual deja de funcionar para iniciar sesión.';
  if (esPropia) {
    pregunta = pregunta + ' Es TU contraseña: anótala antes de cerrar el aviso.';
  }
  return pregunta;
}
