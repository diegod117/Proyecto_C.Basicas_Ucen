// FormularioAjusteCantidades.tsx
// Parte "Cantidades reales" de la página Editar (EVA3): el encargado cuenta
// el recurso y escribe cuántas unidades hay en cada estado, con un motivo.
// Se guarda como un "Ajuste de inventario" (POST /api/movimientos/), así el
// cambio queda en el historial con las cantidades de antes y de después.
// Solo para recursos SIN n° de serie: en equipos e instrumentos cada unidad
// cambia de estado en la ficha (la página muestra un aviso en su lugar).
// Usa los estilos de FormularioNuevoRecurso.css y EdicionRecurso.css.
// Cubre: HU-06 (historial), RF-01 (cantidades por estado), RF-13

import { useState } from 'react';
import type { FormEvent } from 'react';
import type { Recurso, EstadoRecurso } from '../types/Recurso';
import { ajustarCantidades } from '../services/movimientosService';
import { obtenerRecursoPorId } from '../services/recursosService';
import { textoEstado } from '../utils/inventario';
import {
  ESTADOS_AJUSTE,
  cantidadesDesdeTextos,
  textosDesdeCantidades,
  validarAjuste,
} from '../utils/editarRecurso';

interface PropsFormularioAjusteCantidades {
  recurso: Recurso;
  // Se llama después de guardar, para que App redibuje con las cantidades nuevas
  onGuardado: () => void;
}

// Componente FormularioAjusteCantidades
// Recibe: el recurso y la función para avisar que se guardó.
// Devuelve: un campo por estado (lleno con la cantidad de hoy) y el motivo.
function FormularioAjusteCantidades(props: PropsFormularioAjusteCantidades) {
  const actuales = props.recurso.cantidades;
  const [textos, setTextos] = useState(textosDesdeCantidades(actuales));
  const [motivo, setMotivo] = useState('');
  const [mensajeError, setMensajeError] = useState('');
  const [mensajeExito, setMensajeExito] = useState('');
  const [guardando, setGuardando] = useState(false);

  // Total con lo escrito (los campos vacíos o inválidos cuentan como 0)
  let totalNuevo = 0;
  for (const estado of ESTADOS_AJUSTE) {
    const numero = Number(textos[estado]);
    if (Number.isInteger(numero) && numero > 0) {
      totalNuevo = totalNuevo + numero;
    }
  }
  let totalActual = 0;
  for (const estado of ESTADOS_AJUSTE) {
    totalActual = totalActual + actuales[estado];
  }

  function cambiarCantidad(estado: EstadoRecurso, valor: string) {
    setTextos({ ...textos, [estado]: valor });
    setMensajeError('');
    setMensajeExito('');
  }

  async function guardar(evento: FormEvent) {
    evento.preventDefault();
    const error = validarAjuste(textos, motivo, actuales);
    if (error !== '') {
      setMensajeError(error);
      return;
    }

    setGuardando(true);
    const seGuardo = await ajustarCantidades(props.recurso.id, cantidadesDesdeTextos(textos), motivo);
    setGuardando(false);
    if (!seGuardo) {
      setMensajeError('No se pudo guardar el ajuste. Revisa tu conexión e inténtalo de nuevo.');
      return;
    }

    // El servicio ya volvió a pedir el recurso: partimos de lo que guardó Django
    const recursoNuevo = obtenerRecursoPorId(props.recurso.id);
    if (recursoNuevo !== undefined) {
      setTextos(textosDesdeCantidades(recursoNuevo.cantidades));
    }
    setMotivo('');
    setMensajeExito('Ajuste guardado. Quedó registrado en el historial del recurso.');
    props.onGuardado();
  }

  return (
    <form className="nuevo-recurso editar-recurso-tarjeta" onSubmit={guardar} noValidate>
      <h3 className="editar-recurso-subtitulo">Cantidades reales</h3>
      <p className="texto-secundario">
        Cuenta el recurso y escribe cuántas unidades hay en cada estado. El cambio queda en el
        historial como "Ajuste de inventario", con las cantidades de antes y de después.
      </p>

      <div className="editar-recurso-cantidades">
        {ESTADOS_AJUSTE.map((estado) => (
          <label key={estado} className="nuevo-recurso-campo">
            {textoEstado(estado)}
            <input
              type="number"
              min="0"
              value={textos[estado]}
              onChange={(evento) => cambiarCantidad(estado, evento.target.value)}
            />
            <span className="editar-recurso-ayuda">Hoy: {actuales[estado]}</span>
          </label>
        ))}
      </div>

      <p className="editar-recurso-total">
        Total: <strong>{totalNuevo}</strong> (hoy {totalActual})
      </p>

      <label className="nuevo-recurso-campo">
        Motivo del ajuste
        <input
          type="text"
          placeholder='Ej: "Conteo de inventario de diciembre"'
          value={motivo}
          onChange={(evento) => {
            setMotivo(evento.target.value);
            setMensajeError('');
            setMensajeExito('');
          }}
        />
      </label>

      {mensajeError !== '' && <p className="nuevo-recurso-error">{mensajeError}</p>}
      {mensajeExito !== '' && <p className="editar-recurso-exito">{mensajeExito}</p>}

      <div className="nuevo-recurso-botones">
        <button type="submit" className="boton-principal" disabled={guardando}>
          {guardando ? 'Guardando...' : 'Guardar ajuste'}
        </button>
      </div>
    </form>
  );
}

export default FormularioAjusteCantidades;
