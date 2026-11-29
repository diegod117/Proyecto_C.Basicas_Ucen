// erroresApi.ts
// Convierte la respuesta de error de Django REST Framework en un mensaje
// para mostrar en pantalla. Lo usa services/api.ts.
// Cubre: EVA3, conexión front-back (J6), HU-16 (errores por fila de la
//        importación, J9)

// juntarErroresDeCampos
// Recibe: un objeto con errores por campo, ej: {"nombre": ["Este campo..."]}.
// Devuelve: una lista de textos, ej: ["nombre: Este campo..."].
// El valor de cada campo puede venir como lista de textos o como un texto solo.
function juntarErroresDeCampos(objeto: Record<string, unknown>): string[] {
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
  return partes;
}

// juntarErroresPorFila
// Recibe: la lista "errores" que manda POST /api/recursos/importar/, ej:
//   [{"fila": 9, "errores": {"nombre": ["Este campo no puede estar en blanco."]}}]
// Devuelve: una lista de textos, ej: ["Fila 9: nombre: Este campo..."].
// "fila" es el número de fila del Excel; si viene null (un error de la
// petición entera), se omite el "Fila N:".
function juntarErroresPorFila(errores: unknown[]): string[] {
  const partes: string[] = [];
  for (const elemento of errores) {
    if (elemento === null || typeof elemento !== 'object') {
      continue; // no tiene la forma esperada: se salta
    }
    const errorFila = elemento as Record<string, unknown>;
    let camposConError: string[] = [];
    if (errorFila.errores !== null && typeof errorFila.errores === 'object') {
      camposConError = juntarErroresDeCampos(errorFila.errores as Record<string, unknown>);
    }
    let texto = camposConError.join(' ');
    if (typeof errorFila.fila === 'number') {
      texto = 'Fila ' + errorFila.fila + ': ' + texto;
    }
    partes.push(texto);
  }
  return partes;
}

// mensajeDeErrorApi
// Recibe: el cuerpo de la respuesta de error (ya leído como JSON, o null)
// y el código HTTP.
// Devuelve: un texto en español para el usuario.
// Django manda los errores de tres formas:
//   {"detail": "No tiene permiso para realizar esta acción."}
//   {"cantidad": ["Debe ser mayor que 0."], "nombre": ["Este campo es requerido."]}
//   {"detail": "No se guardó ningún recurso...", "errores": [{"fila": 9, "errores": {...}}]}
//   (la última solo la usa la importación del Excel)
export function mensajeDeErrorApi(datos: unknown, estado: number): string {
  // typeof null también es 'object', por eso se revisa aparte
  if (datos !== null && typeof datos === 'object' && !Array.isArray(datos)) {
    // Record<string, unknown> = "objeto con claves de texto y valores de cualquier tipo"
    const objeto = datos as Record<string, unknown>;

    if (typeof objeto.detail === 'string') {
      // El detail se escribe una sola vez; los errores por fila van después
      if (Array.isArray(objeto.errores)) {
        const filas = juntarErroresPorFila(objeto.errores);
        if (filas.length > 0) {
          return objeto.detail + ' ' + filas.join(' ');
        }
      }
      return objeto.detail;
    }

    // Errores por campo: juntamos todos en un solo texto
    const partes = juntarErroresDeCampos(objeto);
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
