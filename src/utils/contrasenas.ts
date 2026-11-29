// contrasenas.ts
// Genera la contraseña inicial de un usuario nuevo (o una nueva si la olvidó).
// Antes Firebase mandaba un correo con un enlace para crearla; el back de Django
// no manda correos, así que el encargado ve la contraseña UNA vez y se la entrega.
// Es una función pura (no guarda nada), por eso se puede probar sola.
// Cubre: HU-15, RF-14 (CA-15.2), EVA3 (J9)

// crearContrasenaTemporal
// No recibe nada. Devuelve una contraseña al azar de 14 caracteres.
// crypto.getRandomValues da números al azar seguros (Math.random no sirve para
// contraseñas). No usa letras que se confunden al dictarlas (I, l, O, 0, 1).
// Al final van una minúscula, una mayúscula y un número, por si Django exige
// mezclar (sus validadores rechazan contraseñas cortas, comunes o solo números).
export function crearContrasenaTemporal(): string {
  const caracteres = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const azar = new Uint32Array(11);
  crypto.getRandomValues(azar);
  let contrasena = '';
  for (const numero of azar) {
    contrasena = contrasena + caracteres[numero % caracteres.length];
  }
  return contrasena + 'aA7';
}
