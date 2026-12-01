// EdicionRecurso.tsx
// Página "Editar recurso" (/inventario/<id>/editar, EVA3). Al recibir la app,
// el encargado revisa cada recurso: corrige sus datos (nombre, categoría,
// marca...) y deja sus cantidades reales de cada estado (ajuste de inventario).
// Se abre con el botón "Editar" de la tarjeta del inventario o de la ficha.
// Cubre: HU-02, HU-06, RF-01, RF-08, RF-12, RNF-03 (solo el encargado)

import type { Recurso } from '../types/Recurso';
import FormularioDatosRecurso from './FormularioDatosRecurso';
import FormularioAjusteCantidades from './FormularioAjusteCantidades';
import './FormularioNuevoRecurso.css';
import './EdicionRecurso.css';

interface PropsEdicionRecurso {
  recurso: Recurso;
  // Vuelve a la ficha del recurso
  onVolver: () => void;
  // Avisa que se guardó algo (viaja hasta App, que redibuja todo)
  onCambio: () => void;
}

// Componente EdicionRecurso
// Recibe: el recurso, la función para volver a su ficha y la de aviso de cambios.
// Devuelve: los dos formularios (datos y cantidades reales).
function EdicionRecurso(props: PropsEdicionRecurso) {
  const recurso = props.recurso;

  return (
    <div className="editar-recurso">
      {/* Ruta de navegación, igual que en la ficha */}
      <div className="ficha-ruta">
        <button className="ficha-boton-volver" onClick={props.onVolver}>
          ← Volver a la ficha
        </button>
        <span className="ficha-ruta-separador">/</span>
        <span className="ficha-ruta-actual">Editar · {recurso.nombre}</span>
      </div>

      <h2 className="nuevo-recurso-titulo">Editar recurso</h2>
      <p className="texto-secundario">
        Ubicación: <strong>{recurso.ubicacion.codigo}</strong>. Para moverlo de lugar usa
        "Cambiar ubicación" en su ficha.
      </p>

      <div className="editar-recurso-columnas">
        {/* key: si se abre otro recurso, el formulario parte de cero con sus datos */}
        <FormularioDatosRecurso key={'datos-' + recurso.id} recurso={recurso} onGuardado={props.onCambio} />

        {recurso.unidades === undefined && (
          <FormularioAjusteCantidades
            key={'ajuste-' + recurso.id}
            recurso={recurso}
            onGuardado={props.onCambio}
          />
        )}
        {/* Equipos e instrumentos: cada unidad tiene su n° de serie, así que
            no se puede decir "hay 3 dañados" sin saber cuáles */}
        {recurso.unidades !== undefined && (
          <div className="nuevo-recurso editar-recurso-tarjeta">
            <h3 className="editar-recurso-subtitulo">Cantidades reales</h3>
            <p className="texto-secundario">
              Este recurso se maneja por unidades con n° de serie ({recurso.unidades.length} en
              total). En su ficha cambia el estado de cada unidad con "Cambiar estado", o agrega las
              que falten con "Registrar entrada".
            </p>
            <button type="button" className="boton-secundario" onClick={props.onVolver}>
              Ir a la ficha
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default EdicionRecurso;
