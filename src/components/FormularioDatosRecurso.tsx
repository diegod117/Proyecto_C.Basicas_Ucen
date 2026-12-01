// FormularioDatosRecurso.tsx
// Parte "Datos del recurso" de la página Editar (EVA3): nombre, categoría,
// marca, proveedor, n° de serie, observación, stock mínimo y fecha de
// adquisición. Se guarda con PATCH /api/recursos/{id}/ (recursosService).
// La ubicación se cambia en la ficha ("Cambiar ubicación"), porque deja su
// propio registro en el historial (HU-11).
// Usa los estilos de FormularioNuevoRecurso.css y EdicionRecurso.css.
// Cubre: HU-02, RF-08 (categoría), RF-12 y HU-13 (fecha), HU-09 (stock mínimo)

import { useState } from 'react';
import type { FormEvent } from 'react';
import type { Recurso } from '../types/Recurso';
import { obtenerCategorias } from '../services/configuracionService';
import { editarRecurso } from '../services/recursosService';
import { obtenerFechaHoy } from '../utils/fechas';
import {
  categoriasCompatibles,
  datosEdicionDesdeRecurso,
  validarEdicionRecurso,
} from '../utils/editarRecurso';

interface PropsFormularioDatosRecurso {
  recurso: Recurso;
  // Se llama después de guardar, para que App redibuje con los datos nuevos
  onGuardado: () => void;
}

// Componente FormularioDatosRecurso
// Recibe: el recurso y la función para avisar que se guardó.
// Devuelve: el formulario con los datos del recurso, ya llenos con lo que tiene hoy.
function FormularioDatosRecurso(props: PropsFormularioDatosRecurso) {
  // Parte con los datos actuales del recurso (useState solo usa este valor la primera vez)
  const [datos, setDatos] = useState(datosEdicionDesdeRecurso(props.recurso));
  const [mensajeError, setMensajeError] = useState('');
  const [mensajeExito, setMensajeExito] = useState('');
  const [guardando, setGuardando] = useState(false);

  // Solo las categorías que se manejan igual que la actual (ver utils/editarRecurso.ts)
  const categorias = categoriasCompatibles(props.recurso.categoria, obtenerCategorias());

  // cambiarCampo
  // Recibe: el nombre del campo y su valor nuevo. Copia los datos con ese campo
  // cambiado ("..." copia el objeto; [campo] usa el texto como nombre de la propiedad).
  function cambiarCampo(campo: keyof typeof datos, valor: string) {
    setDatos({ ...datos, [campo]: valor });
    setMensajeError('');
    setMensajeExito('');
  }

  async function guardar(evento: FormEvent) {
    evento.preventDefault();
    const error = validarEdicionRecurso(datos, obtenerFechaHoy());
    if (error !== '') {
      setMensajeError(error);
      return;
    }

    setGuardando(true);
    const seGuardo = await editarRecurso(props.recurso.id, datos);
    setGuardando(false);
    if (!seGuardo) {
      setMensajeError('No se pudieron guardar los datos. Revisa tu conexión e inténtalo de nuevo.');
      return;
    }
    setMensajeExito('Datos guardados.');
    props.onGuardado();
  }

  return (
    <form className="nuevo-recurso editar-recurso-tarjeta" onSubmit={guardar} noValidate>
      <h3 className="editar-recurso-subtitulo">Datos del recurso</h3>

      <fieldset className="nuevo-recurso-grupo">
        <legend>Recurso</legend>
        <label className="nuevo-recurso-campo">
          Nombre
          <input
            type="text"
            value={datos.nombre}
            onChange={(evento) => cambiarCampo('nombre', evento.target.value)}
          />
        </label>

        <div className="nuevo-recurso-fila">
          <label className="nuevo-recurso-campo">
            Categoría
            <select
              value={datos.categoria}
              onChange={(evento) => cambiarCampo('categoria', evento.target.value)}
            >
              {categorias.map((categoria) => (
                <option key={categoria.clave} value={categoria.clave}>
                  {categoria.nombre}
                </option>
              ))}
            </select>
          </label>
          <label className="nuevo-recurso-campo">
            Fecha de adquisición
            <input
              type="date"
              max={obtenerFechaHoy()}
              value={datos.fechaAdquisicion}
              onChange={(evento) => cambiarCampo('fechaAdquisicion', evento.target.value)}
            />
          </label>
        </div>

        <label className="nuevo-recurso-campo">
          Stock mínimo (opcional: avisa cuando quedan pocas unidades)
          <input
            type="number"
            min="0"
            value={datos.stockMinimoTexto}
            onChange={(evento) => cambiarCampo('stockMinimoTexto', evento.target.value)}
          />
        </label>
      </fieldset>

      <fieldset className="nuevo-recurso-grupo">
        <legend>Datos de la planilla</legend>
        <div className="nuevo-recurso-fila">
          <label className="nuevo-recurso-campo">
            Marca
            <input
              type="text"
              value={datos.marca}
              onChange={(evento) => cambiarCampo('marca', evento.target.value)}
            />
          </label>
          <label className="nuevo-recurso-campo">
            Proveedor
            <input
              type="text"
              value={datos.proveedor}
              onChange={(evento) => cambiarCampo('proveedor', evento.target.value)}
            />
          </label>
        </div>
        <label className="nuevo-recurso-campo">
          N° de serie
          <input
            type="text"
            value={datos.numeroSerie}
            onChange={(evento) => cambiarCampo('numeroSerie', evento.target.value)}
          />
        </label>
        <label className="nuevo-recurso-campo">
          Observación
          <textarea
            rows={3}
            value={datos.observacion}
            onChange={(evento) => cambiarCampo('observacion', evento.target.value)}
          />
        </label>
      </fieldset>

      {mensajeError !== '' && <p className="nuevo-recurso-error">{mensajeError}</p>}
      {mensajeExito !== '' && <p className="editar-recurso-exito">{mensajeExito}</p>}

      <div className="nuevo-recurso-botones">
        <button type="submit" className="boton-principal" disabled={guardando}>
          {guardando ? 'Guardando...' : 'Guardar datos'}
        </button>
      </div>
    </form>
  );
}

export default FormularioDatosRecurso;
