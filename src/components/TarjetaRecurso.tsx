// TarjetaRecurso.tsx
// Tarjeta que muestra el resumen de UN recurso del inventario:
// nombre, categoría, laboratorio, cantidad total y disponible,
// y una etiqueta de color por cada estado que tenga unidades.
// Al hacer clic en la tarjeta se abre la ficha del recurso (HU-02).
// El encargado ve además un mini botón "Editar" (EVA3) que abre la página
// para corregir los datos y las cantidades reales del recurso.
// Cubre: HU-01, HU-02, RF-02 (cantidad operativa), RF-08 (categoría), RF-10 (ubicación)

import type { Recurso } from '../types/Recurso';
import {
  textoEstado,
  textoCategoria,
  calcularCantidadTotal,
  obtenerEstadosConUnidades,
} from '../utils/inventario';
import { calcularUnidadesEnReservaAhora } from '../utils/estadoReserva';
import './TarjetaRecurso.css';

// Props que recibe la tarjeta: el recurso que tiene que mostrar.
// El componente padre (la página de inventario) decide QUÉ recurso;
// la tarjeta solo se encarga de CÓMO se ve.
interface PropsTarjetaRecurso {
  recurso: Recurso;
  // Función que se llama al hacer clic en la tarjeta. Recibe el id del
  // recurso para que la página sepa CUÁL abrir. La tarjeta no abre la
  // ficha por sí sola: solo avisa, y la página decide qué hacer.
  onSeleccionar: (idRecurso: number) => void;
  // Si viene, se muestra el botón "Editar" (solo el encargado, RNF-03).
  // Es opcional: la página no lo pasa a los demás roles.
  onEditar?: (idRecurso: number) => void;
}

// Componente TarjetaRecurso
// Recibe: un recurso y la función para seleccionarlo (por props).
// Devuelve: la tarjeta con el resumen de ese recurso.
function TarjetaRecurso(props: PropsTarjetaRecurso) {
  const recurso = props.recurso;

  // Los cálculos se hacen ANTES del return, usando las funciones de utils.
  // Así el JSX de abajo queda simple: solo muestra los resultados.
  const cantidadTotal = calcularCantidadTotal(recurso);
  // Las unidades que están en una reserva EN CURSO no están en el
  // laboratorio: las restamos de las disponibles. Cuando la reserva
  // termina, vuelven solas (ver utils/estadoReserva.ts).
  const enReservaAhora = calcularUnidadesEnReservaAhora(recurso.id);
  let cantidadDisponible = recurso.cantidades.disponible - enReservaAhora;
  if (cantidadDisponible < 0) {
    cantidadDisponible = 0;
  }
  const estadosConUnidades = obtenerEstadosConUnidades(recurso);

  // Texto del laboratorio con el formato torre + sala, ej: "Torre B · Sala 307"
  const textoLaboratorio = 'Torre ' + recurso.ubicacion.torre + ' · Sala ' + recurso.ubicacion.sala;

  // "disponible" o "disponibles" según la cantidad (1 disponible, 12 disponibles)
  let textoDisponibles = 'disponibles';
  if (cantidadDisponible === 1) {
    textoDisponibles = 'disponible';
  }

  return (
    // Al hacer clic en cualquier parte de la tarjeta, avisamos el id del recurso
    <article className="tarjeta-recurso" onClick={() => props.onSeleccionar(recurso.id)}>
      <div className="tarjeta-cabecera">
        <span className="tarjeta-categoria">{textoCategoria(recurso.categoria)}</span>
        <span className="tarjeta-codigo">{recurso.ubicacion.codigo}</span>
        {props.onEditar !== undefined && (
          <button
            type="button"
            className="tarjeta-boton-editar"
            aria-label={'Editar ' + recurso.nombre}
            onClick={(evento) => {
              // stopPropagation: el clic NO sigue hacia la tarjeta, así no
              // se abre la ficha además de la página de edición
              evento.stopPropagation();
              if (props.onEditar !== undefined) {
                props.onEditar(recurso.id);
              }
            }}
          >
            Editar
          </button>
        )}
      </div>

      <div className="tarjeta-cuerpo">
        <h3 className="tarjeta-nombre">{recurso.nombre}</h3>
        <p className="tarjeta-laboratorio">{textoLaboratorio}</p>
        <p className="tarjeta-cantidad">
          Cantidad: {cantidadTotal} ({cantidadDisponible} {textoDisponibles}
          {enReservaAhora > 0 && ' · ' + enReservaAhora + ' en reserva ahora'})
        </p>

        <div className="tarjeta-etiquetas">
          {/* .map() recorre la lista de estados y por cada uno devuelve
              una etiqueta <span>. React necesita una "key" distinta en cada
              elemento de una lista para saber cuál es cuál al redibujar;
              usamos el nombre del estado porque no se repite. */}
          {estadosConUnidades.map((estado) => (
            <span key={estado} className={'etiqueta etiqueta-' + estado}>
              {textoEstado(estado)} ({recurso.cantidades[estado]})
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}

export default TarjetaRecurso;
