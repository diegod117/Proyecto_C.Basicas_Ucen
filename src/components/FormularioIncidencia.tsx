// FormularioIncidencia.tsx
// Formulario para registrar una incidencia en el laboratorio (HU-04).
// Campos: recurso afectado, docente presente, descripción y personas afectadas.
// Valida que los campos obligatorios estén llenos antes de guardar.
// RNF-02: el registro se completa en 5 pasos como máximo.
// Cubre: HU-04 (formulario de incidencia), RF-05 (registro de incidencia),
// HU-10 (quién la registró lo guarda Django), HU-12 (unidad afectada)
// EVA3 (D3): se guarda en /api/incidencias/ y el docente se elige de una lista.

import { useState } from 'react';
import { obtenerRecursos, obtenerRecursoPorId } from '../services/recursosService';
import { agregarIncidencia } from '../services/incidenciasService';
import CampoUnidadIncidencia from './CampoUnidadIncidencia';
import CampoDocentePresente from './CampoDocentePresente';
import './FormularioIncidencia.css';

// Props que recibe el formulario desde la página.
// onIncidenciaRegistrada se llama cuando el formulario se envía con éxito,
// para que la página pueda mostrar un mensaje o actualizar la vista.
interface PropsFormularioIncidencia {
  onIncidenciaRegistrada: () => void;
}

// Componente FormularioIncidencia
// Recibe: onIncidenciaRegistrada (función que avisa a la página que se registró)
// Devuelve: el formulario con los campos de la incidencia.
function FormularioIncidencia(props: PropsFormularioIncidencia) {
  // Obtenemos la lista de recursos para llenar el <select>.
  // Viene del servicio de Johann (recursosService).
  const recursos = obtenerRecursos();

  // Estado de cada campo del formulario (formulario controlado).
  // "Controlado" significa que React guarda el valor actual de cada campo
  // con useState, y el campo siempre muestra ese valor.
  const [recursoId, setRecursoId] = useState<string>('');
  // Número de serie de la unidad afectada ('' = sin indicar). Es opcional (HU-12).
  const [unidad, setUnidad] = useState('');
  // id del docente elegido en la lista ('' = todavía no se elige)
  const [docentePresenteId, setDocentePresenteId] = useState('');
  const [descripcion, setDescripcion] = useState('');

  // Estado del checkbox: ¿hubo personas afectadas? (true o false)
  // Parte en false porque la mayoría de incidencias no afectan personas.
  const [hayPersonasAfectadas, setHayPersonasAfectadas] = useState(false);

  // Detalle de la afectación: solo se usa si hayPersonasAfectadas es true.
  // Es el campo opcional ("?") del tipo Incidencia.
  const [detalleAfectacion, setDetalleAfectacion] = useState('');

  // Mensaje de error que se muestra si falta algún campo obligatorio.
  // Si es un texto vacío, no se muestra nada.
  const [mensajeError, setMensajeError] = useState('');

  // Estado para saber si estamos esperando a que Django guarde.
  const [guardando, setGuardando] = useState(false);

  // manejarEnvio
  // Se ejecuta cuando el usuario hace clic en "Registrar".
  // Recibe el evento del formulario. No devuelve nada.
  async function manejarEnvio(evento: React.FormEvent) {
    // preventDefault evita que el navegador recargue la página
    // (comportamiento por defecto de un <form>).
    evento.preventDefault();

    // Validación: los 3 campos obligatorios deben estar llenos.
    // .trim() quita espacios al inicio y al final.
    if (recursoId === '') {
      setMensajeError('Debe seleccionar un recurso afectado.');
      return;
    }
    if (docentePresenteId === '') {
      setMensajeError('Debe seleccionar el docente presente.');
      return;
    }
    if (descripcion.trim() === '') {
      setMensajeError('Debe escribir una descripción de lo ocurrido.');
      return;
    }
    // Si se marcó que hubo personas afectadas, el detalle es obligatorio:
    // sin él, la incidencia quedaría registrada sin saber qué les pasó (RF-05).
    if (hayPersonasAfectadas && detalleAfectacion.trim() === '') {
      setMensajeError('Debe describir cómo fueron afectadas las personas.');
      return;
    }

    // Si llegamos aquí, todo está bien. Limpiamos el error y activamos "guardando".
    setMensajeError('');
    setGuardando(true);

    try {
      // Guardamos la incidencia usando el servicio. La fecha, el estado
      // "pendiente" y quién la registra los pone Django (HU-10).
      await agregarIncidencia({
        recursoId: Number(recursoId),
        unidad: unidad === '' ? undefined : unidad,
        docentePresenteId: Number(docentePresenteId),
        descripcion: descripcion.trim(),
        hayPersonasAfectadas,
        detalleAfectacion: hayPersonasAfectadas ? detalleAfectacion.trim() : undefined,
      });

      // Limpiamos todos los campos para que el formulario quede listo
      // para registrar otra incidencia.
      setRecursoId('');
      setUnidad('');
      setDocentePresenteId('');
      setDescripcion('');
      setHayPersonasAfectadas(false);
      setDetalleAfectacion('');

      // Avisamos a la página que se registró una incidencia.
      props.onIncidenciaRegistrada();
    } catch (error) {
      // Si Django rechazó los datos, su mensaje viene en error.message
      // (ErrorApi es un Error). Así se ve qué campo falta o está mal (CA-04.4).
      console.error('Error al guardar incidencia:', error);
      if (error instanceof Error) {
        setMensajeError(error.message);
      } else {
        setMensajeError('Error al guardar la incidencia. Revise su conexión.');
      }
    } finally {
      // Ya terminamos de intentar guardar (haya funcionado o no)
      setGuardando(false);
    }
  }

  return (
    <form className="formulario-incidencia" onSubmit={manejarEnvio}>
      <h3 className="formulario-incidencia-titulo">Registrar incidencia</h3>
      <p className="formulario-incidencia-subtitulo">
        Registre un accidente o problema ocurrido en el laboratorio.
      </p>

      {/* Campo 1: Recurso afectado (select con los recursos del inventario) */}
      <div className="campo-formulario">
        <label htmlFor="campo-recurso">Recurso afectado</label>
        <select
          id="campo-recurso"
          value={recursoId}
          onChange={(evento) => {
            setRecursoId(evento.target.value);
            // La unidad elegida era de otro recurso: se borra
            setUnidad('');
          }}
        >
          <option value="">-- Seleccione un recurso --</option>
          {recursos.map((recurso) => (
            <option key={recurso.id} value={recurso.id}>
              {recurso.nombre}
            </option>
          ))}
        </select>
      </div>

      {/* Campo opcional: la unidad afectada, solo si el recurso tiene unidades (HU-12) */}
      <CampoUnidadIncidencia
        recurso={recursoId === '' ? undefined : obtenerRecursoPorId(Number(recursoId))}
        valor={unidad}
        onCambiar={setUnidad}
      />

      {/* Campo 2: Docente presente, elegido de la lista de docentes del back */}
      <CampoDocentePresente valor={docentePresenteId} onCambiar={setDocentePresenteId} />

      {/* Campo 3: Descripción de lo que ocurrió (textarea) */}
      <div className="campo-formulario">
        <label htmlFor="campo-descripcion">Descripción</label>
        <textarea
          id="campo-descripcion"
          placeholder="Describa qué ocurrió..."
          rows={4}
          value={descripcion}
          onChange={(evento) => setDescripcion(evento.target.value)}
        />
      </div>

      {/* Campo 4: ¿Hubo personas afectadas? (checkbox) */}
      {/* Un checkbox usa "checked" en vez de "value", y el evento
          entrega true o false en "evento.target.checked". */}
      <div className="campo-formulario campo-checkbox">
        <label>
          <input
            type="checkbox"
            checked={hayPersonasAfectadas}
            onChange={(evento) => setHayPersonasAfectadas(evento.target.checked)}
          />
          ¿Hubo personas afectadas?
        </label>
      </div>

      {/* Campo 5: Detalle de la afectación (solo si se marcó el checkbox) */}
      {/* "hayPersonasAfectadas && ..." es renderizado condicional:
          React solo muestra lo que viene después del && si la condición es true. */}
      {hayPersonasAfectadas && (
        <div className="campo-formulario">
          <label htmlFor="campo-detalle-afectacion">Detalle de la afectación</label>
          <textarea
            id="campo-detalle-afectacion"
            placeholder="Describa cómo fueron afectadas las personas..."
            rows={3}
            value={detalleAfectacion}
            onChange={(evento) => setDetalleAfectacion(evento.target.value)}
          />
        </div>
      )}

      {/* Mensaje de error: solo se muestra si hay texto en mensajeError */}
      {mensajeError !== '' && (
        <p className="mensaje-error">{mensajeError}</p>
      )}

      {/* Botón para registrar la incidencia */}
      <button type="submit" className="boton-registrar" disabled={guardando}>
        {guardando ? 'Guardando...' : 'Registrar incidencia'}
      </button>
    </form>
  );
}

export default FormularioIncidencia;
