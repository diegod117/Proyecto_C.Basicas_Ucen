// BuscadorRecurso.tsx
// Campo para elegir un recurso escribiendo parte de su nombre, sala o
// categoría. Debajo se ve la lista de resultados y se elige con un clic.
// Reemplaza al <select> de los formularios de reserva e incidencia: con los
// ~150 recursos de la planilla, buscar en un <select> ya no servía (EVA3).
// Cubre: HU-03 (elegir el recurso a reservar), HU-04 (recurso afectado)

import { useState } from 'react';
import type { Recurso } from '../types/Recurso';
import { buscarRecursos, MAXIMO_RESULTADOS } from '../utils/buscadorRecurso';
import './BuscadorRecurso.css';

interface PropsBuscadorRecurso {
  // id del campo de texto, para que el <label> del formulario apunte a él
  idCampo: string;
  // Recursos entre los que se busca
  recursos: Recurso[];
  // id del recurso elegido, como texto ('' = ninguno), igual que el antiguo <select>
  recursoId: string;
  // Avisa al formulario el recurso elegido ('' al presionar "Cambiar")
  onCambiar: (recursoId: string) => void;
}

// Componente BuscadorRecurso
// Recibe: el id del campo, los recursos, el elegido y la función para cambiarlo.
// Devuelve: el recurso elegido con un botón "Cambiar", o el buscador con su lista.
function BuscadorRecurso(props: PropsBuscadorRecurso) {
  // Lo que el usuario va escribiendo (solo lo necesita este componente)
  const [texto, setTexto] = useState('');

  // Si ya hay un recurso elegido, se muestra en un campo de solo lectura
  const elegido = props.recursos.find((recurso) => String(recurso.id) === props.recursoId);
  if (elegido !== undefined) {
    return (
      <div className="buscador-recurso-elegido">
        <input
          id={props.idCampo}
          type="text"
          readOnly
          value={elegido.nombre + ' (' + elegido.ubicacion.codigo + ')'}
        />
        <button
          type="button"
          className="buscador-recurso-cambiar"
          onClick={function () {
            setTexto('');
            props.onCambiar('');
          }}
        >
          Cambiar
        </button>
      </div>
    );
  }

  const resultado = buscarRecursos(props.recursos, texto, MAXIMO_RESULTADOS);

  return (
    <div className="buscador-recurso">
      <input
        id={props.idCampo}
        type="search"
        placeholder="Escribe el nombre, la sala o la categoría"
        autoComplete="off"
        value={texto}
        onChange={function (evento) {
          setTexto(evento.target.value);
        }}
      />

      {resultado.total === 0 ? (
        <p className="buscador-recurso-aviso">Ningún recurso coincide con "{texto}".</p>
      ) : (
        <ul className="buscador-recurso-lista">
          {resultado.recursos.map(function (recurso) {
            return (
              <li key={recurso.id}>
                {/* type="button": si fuera "submit" (el valor por defecto
                    dentro de un <form>), elegir un recurso enviaría el formulario */}
                <button
                  type="button"
                  className="buscador-recurso-opcion"
                  onClick={function () {
                    props.onCambiar(String(recurso.id));
                  }}
                >
                  <span className="buscador-recurso-nombre">{recurso.nombre}</span>
                  <span className="buscador-recurso-detalle">
                    {recurso.ubicacion.codigo} · {recurso.cantidades.disponible} disponible(s)
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {/* Si hay más coincidencias de las que se dibujan, se pide acotar */}
      {resultado.total > resultado.recursos.length && (
        <p className="buscador-recurso-aviso">
          Mostrando {resultado.recursos.length} de {resultado.total}. Escribe más para acotar.
        </p>
      )}
    </div>
  );
}

export default BuscadorRecurso;
