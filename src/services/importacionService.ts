// importacionService.ts
// Servicio que guarda en el back los recursos leídos de la planilla Excel, por
// tandas, con POST /api/recursos/importar/ (EVA3, J9).
// El back guarda cada tanda ENTERA o no guarda nada (transaction.atomic): si una
// fila viene mala, responde 400 con los errores de cada fila y la carga se detiene.
// ¿Por qué un endpoint y no un POST por recurso? Así son unas 16 peticiones en
// vez de más de 250 (recursos + unidades) contra un servidor gratuito lento.
// Cubre: HU-16, RF-15 (CA-16.3: se guardan solo las filas válidas; CA-16.4:
//        los recursos quedan "disponibles")

import type { FilaRevisada, ResultadoGuardado } from '../types/Importacion';
import type { RecursoParaApi } from '../types/InventarioApi';
import { pedirApi } from './api';
import { armarRecursoParaApi } from './adaptadorInventario';
import { obtenerCategoriaPorClave, buscarIdSala } from './configuracionService';
import { cargarRecursos } from './recursosService';

// Recursos por tanda (plan-eva3, sección 4). El back acepta hasta 50.
export const RECURSOS_POR_TANDA = 9;

// Lo que se manda por cada fila: los datos del recurso + el n° de fila del
// Excel, para que el back informe los errores con ESE número.
interface FilaParaApi extends RecursoParaApi {
  fila: number;
}

// armarFila
// Recibe: una fila válida de la vista previa.
// Devuelve: el JSON de esa fila, o null si su categoría o su sala no existen en
// el back (no debería pasar: el paso 1 las crea antes).
function armarFila(fila: FilaRevisada): FilaParaApi | null {
  if (fila.recurso === null) {
    return null;
  }
  const recurso = fila.recurso;
  const categoria = obtenerCategoriaPorClave(recurso.categoria);
  const idSala = buscarIdSala(recurso.ubicacion.torre + recurso.ubicacion.sala);
  if (categoria === undefined || categoria.id === undefined || idSala === undefined) {
    return null;
  }
  // { ...objeto, campo } copia todos los campos y agrega "fila"
  return { ...armarRecursoParaApi(recurso, categoria.id, idSala), fila: fila.numeroFila };
}

// guardarRecursosImportados
// Recibe: las filas válidas de la vista previa (cada una trae su recurso).
// Devuelve: una Promise con cuántos se guardaron, el rango de ids creados y, si
// una tanda falló, el mensaje (con los errores por fila que manda el back).
// Si una tanda falla, se detiene: las tandas anteriores ya quedaron guardadas.
// Al final se vuelve a pedir el inventario, para que la lista muestre los nuevos.
export async function guardarRecursosImportados(filas: FilaRevisada[]): Promise<ResultadoGuardado> {
  const resultado: ResultadoGuardado = {
    guardados: 0,
    primerIdRecurso: 0,
    ultimoIdRecurso: 0,
    fallo: false,
    mensajeError: '',
  };

  for (let inicio = 0; inicio < filas.length; inicio += RECURSOS_POR_TANDA) {
    const tanda: FilaParaApi[] = [];
    for (const fila of filas.slice(inicio, inicio + RECURSOS_POR_TANDA)) {
      const filaParaApi = armarFila(fila);
      if (filaParaApi === null) {
        resultado.fallo = true;
        resultado.mensajeError = 'Fila ' + fila.numeroFila + ': falta crear su categoría o su sala (paso 1).';
        break;
      }
      tanda.push(filaParaApi);
    }
    if (resultado.fallo) {
      break;
    }

    try {
      const respuesta = await pedirApi('/recursos/importar/', 'POST', { recursos: tanda });
      // "ids" trae los id que Django les dio, en el mismo orden de la tanda
      const ids = (respuesta as { ids: number[] }).ids;
      if (resultado.guardados === 0) {
        resultado.primerIdRecurso = ids[0];
      }
      resultado.ultimoIdRecurso = ids[ids.length - 1];
      resultado.guardados = resultado.guardados + ids.length;
    } catch (error) {
      console.error('Error al guardar una tanda de la planilla:', error);
      resultado.fallo = true;
      resultado.mensajeError = (error as Error).message;
      break;
    }
  }

  // Se pide otra vez el inventario completo (también si falló a la mitad)
  try {
    await cargarRecursos();
  } catch (error) {
    console.error('No se pudo actualizar el inventario después de la carga:', error);
  }
  return resultado;
}
