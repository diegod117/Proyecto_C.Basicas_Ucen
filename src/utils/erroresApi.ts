// erroresApi.ts
// Convierte la respuesta de error de Django REST Framework en un mensaje
// para mostrar en pantalla. Lo usa services/api.ts.
// Cubre: EVA3, conexión front-back (J6)

// mensajeDeErrorApi
// Recibe: el cuerpo de la respuesta de error (ya leído como JSON, o null)
// y el código HTTP.
// Devuelve: un texto en español para el usuario.
// Django manda los errores de tres formas:
//   {"detail": "No tiene permiso para realizar esta acción."}
//   {"cantidad": ["Debe ser mayor que 0."], "nombre": ["Este campo es requerido."]}
//   la importación del Excel (J9): {"detail": "...", "errores": [{"fila": 9, "errores": {...}}]}
export function mensajeDeErrorApi(datos: unknown, estado: number): string {
  // typeof null también es 'object', por eso se revisa aparte
  if (datos !== null && typeof datos === 'object' && !Array.isArray(datos)) {
    // Record<string, unknown> = "objeto con claves de texto y valores de cualquier tipo"
    const objeto = datos as Record<string, unknown>;

    // Errores por fila de /api/recursos/importar/: "Fila 9: nombre: ... "
    if (Array.isArray(objeto.errores)) {
      return mensajeErroresPorFila(objeto.detail, objeto.errores);
    }

    if (typeof objeto.detail === 'string') {
      return objeto.detail;
    }

    // Errores por campo: juntamos todos en un solo texto
    const texto = juntarErroresPorCampo(objeto);
    if (texto !== '') {
      return texto;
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

// juntarErroresPorCampo
// Recibe: un objeto {campo: ["mensaje", ...]}. Devuelve: todo en un solo texto,
// ej: "cantidad: Debe ser mayor que 0. nombre: Este campo es requerido."
function juntarErroresPorCampo(objeto: Record<string, unknown>): string {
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
  return partes.join(' ');
}

// mensajeErroresPorFila
// Recibe: el "detail" y la lista "errores" que manda la importación del Excel.
// Devuelve: un texto con una parte por fila, ej:
// "No se guardó ningún recurso... Fila 9: nombre: Este campo no puede estar en blanco."
function mensajeErroresPorFila(detalle: unknown, errores: unknown[]): string {
  const partes: string[] = [];
  if (typeof detalle === 'string') {
    partes.push(detalle);
  }
  for (const elemento of errores) {
    const errorFila = elemento as { fila: number | null; errores: Record<string, unknown> };
    const texto = juntarErroresPorCampo(errorFila.errores);
    if (errorFila.fila === null) {
      partes.push(texto);
    } else {
      partes.push('Fila ' + errorFila.fila + ': ' + texto);
    }
  }
  return partes.join(' ');
}
