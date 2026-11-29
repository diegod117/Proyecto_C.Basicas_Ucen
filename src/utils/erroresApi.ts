// erroresApi.ts
// Convierte la respuesta de error de Django REST Framework en un mensaje
// para mostrar en pantalla. Lo usa services/api.ts.
// Cubre: EVA3, conexión front-back (J6)

// mensajeDeErrorApi
// Recibe: el cuerpo de la respuesta de error (ya leído como JSON, o null)
// y el código HTTP.
// Devuelve: un texto en español para el usuario.
// Django manda los errores de dos formas:
//   {"detail": "No tiene permiso para realizar esta acción."}
//   {"cantidad": ["Debe ser mayor que 0."], "nombre": ["Este campo es requerido."]}
export function mensajeDeErrorApi(datos: unknown, estado: number): string {
  // typeof null también es 'object', por eso se revisa aparte
  if (datos !== null && typeof datos === 'object' && !Array.isArray(datos)) {
    // Record<string, unknown> = "objeto con claves de texto y valores de cualquier tipo"
    const objeto = datos as Record<string, unknown>;

    if (typeof objeto.detail === 'string') {
      return objeto.detail;
    }

    // Errores por campo: juntamos todos en un solo texto
    const partes: string[] = [];
    for (const campo of Object.keys(objeto)) {
      const valor = objeto[campo];
      let texto = '';
      if (Array.isArray(valor)) {
        texto = valor.join(' ');
      } else if (typeof valor === 'string') {
        texto = valor;
      }
      if (texto !== '') {
        // non_field_errors son errores generales: no se muestra el nombre del campo
        if (campo === 'non_field_errors') {
          partes.push(texto);
        } else {
          partes.push(campo + ': ' + texto);
        }
      }
    }
    if (partes.length > 0) {
      return partes.join(' ');
    }
  }

  // Si el back no mandó un mensaje que entendamos, usamos uno según el código
  if (estado === 401 || estado === 403) {
    return 'No tienes permiso para hacer esto, o tu sesión expiró.';
  } else if (estado === 404) {
    return 'No se encontró lo que buscabas.';
  } else if (estado >= 500) {
    return 'El servidor tuvo un error. Intenta de nuevo en unos minutos.';
  } else {
    return 'Ocurrió un error inesperado (código ' + estado + ').';
  }
}
