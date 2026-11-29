// importacionService.ts
// Servicio que guarda en el back (Django) los recursos leídos de la planilla
// Excel, por tandas, con POST /api/recursos/importar/ (solo el encargado).
// El back guarda cada tanda completa o no guarda nada (transaction.atomic).
// Excepción a J8 (decisión de Johann): si falla, se muestra el mensaje del
// back (con el número de fila del Excel), no un mensaje genérico.
// Cubre: HU-16, RF-15 (CA-16.3: se guardan solo las filas válidas; CA-16.4:
//        los recursos quedan "disponibles"), EVA3 J9

import { pedirApi, ErrorApi } from './api';
import { armarCuerpoRecurso } from './adaptadorRecurso';
import type { CuerpoRecursoApi } from './adaptadorRecurso';
import { cargarRecursos } from './recursosService';
import type { FilaRevisada, ResultadoGuardado } from '../types/Importacion';

// Recursos por tanda (plan-eva3, sección 4). El back acepta hasta 50, pero
// con 9 cada petición es corta (el servidor gratuito de Render es lento) y,
// si una tanda falla, se pierden pocas filas. ~143 recursos = 16 peticiones.
export const RECURSOS_POR_TANDA = 9;

// Lo que se envía por cada recurso: lo mismo que POST /api/recursos/ más
// "fila", el número de fila del Excel. Si el back rechaza la fila, el error
// viene con ese número y el encargado la encuentra en la planilla.
// "extends" = tiene todos los campos de CuerpoRecursoApi y además "fila".
interface CuerpoFilaImportada extends CuerpoRecursoApi {
  fila: number;
}

// Lo que responde el back cuando guarda una tanda (201)
interface RespuestaImportar {
  recursos_creados: number;
  unidades_creadas: number;
}

// guardarRecursosImportados
// Recibe: las filas válidas de la vista previa (cada una trae su recurso).
// Devuelve: una Promise con cuántos se guardaron y, si falló, el mensaje.
// Envía de a RECURSOS_POR_TANDA. Si una tanda falla, se detiene (no sigue
// con las otras): las tandas anteriores ya quedaron guardadas.
// Al final SIEMPRE vuelve a pedir los recursos al back, porque la respuesta
// no trae los ids: así el inventario muestra los nuevos y, si se vuelve a
// subir la planilla, esas filas aparecen como "Ya está cargado".
export async function guardarRecursosImportados(validas: FilaRevisada[]): Promise<ResultadoGuardado> {
  const resultado: ResultadoGuardado = { guardados: 0, fallo: false, mensajeError: '' };

  for (let inicio = 0; inicio < validas.length; inicio += RECURSOS_POR_TANDA) {
    const tanda = validas.slice(inicio, inicio + RECURSOS_POR_TANDA);

    // Se arma el JSON de cada fila. armarCuerpoRecurso busca los ids de la
    // categoría y de la sala; si no los encuentra devuelve null.
    const cuerpos: CuerpoFilaImportada[] = [];
    for (const fila of tanda) {
      if (fila.recurso === null) {
        continue; // las filas válidas siempre traen recurso; esto es por seguridad
      }
      const cuerpo = armarCuerpoRecurso(fila.recurso);
      if (cuerpo === null) {
        resultado.fallo = true;
        resultado.mensajeError = 'Fila ' + fila.numeroFila + ': su categoría o su sala no existen en Configuración.';
        break;
      }
      // "..." copia todos los campos del cuerpo y se le agrega "fila"
      cuerpos.push({ ...cuerpo, fila: fila.numeroFila });
    }
    if (resultado.fallo) {
      break;
    }

    try {
      const respuesta = (await pedirApi('/recursos/importar/', 'POST', { recursos: cuerpos })) as RespuestaImportar;
      resultado.guardados = resultado.guardados + respuesta.recursos_creados;
    } catch (error) {
      console.error('Error al guardar una tanda de la planilla:', error);
      resultado.fallo = true;
      if (error instanceof ErrorApi) {
        resultado.mensajeError = error.message;
      } else {
        resultado.mensajeError = 'Ocurrió un error inesperado.';
      }
      break; // esta tanda no se guardó (ninguna de sus filas); las anteriores sí
    }
  }

  // Volver a pedir los recursos. Si falla, cargarRecursos no borra la memoria
  // (falla antes de vaciarla): solo faltarán los nuevos hasta recargar la página.
  if (resultado.guardados > 0) {
    try {
      await cargarRecursos();
    } catch (error) {
      console.error('Los recursos se guardaron, pero no se pudieron volver a pedir:', error);
    }
  }
  return resultado;
}
