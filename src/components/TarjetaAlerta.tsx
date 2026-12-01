// TarjetaAlerta.tsx
// Tarjeta visual que muestra una alerta individual del sistema (HU-05).
// Aplica un color y estilo distintivo según el tipo de alerta:
//   - Mantención (amarillo)
//   - Reparación (rojo)
//   - Reposición (azul)
// La ubicación viene en la misma alerta (la manda Django, EVA3 D3).
// Toda la tarjeta es un enlace a la ficha del recurso de la alerta
// (/inventario/<id>), para revisarlo apenas se ve el aviso (EVA3).
// Cubre: HU-05 (panel de alertas), RF-04, HU-02 (ficha del recurso)

import { Link } from 'react-router-dom';
import type { Alerta, TipoAlerta } from '../types/Alerta';
import { textoTipoAlerta } from '../utils/alertas';
import './TarjetaAlerta.css';

interface PropsTarjetaAlerta {
  alerta: Alerta;
}

// clasePorTipo
// Devuelve la clase CSS correspondiente al tipo de alerta para darle color.
function clasePorTipo(tipo: TipoAlerta): string {
  if (tipo === 'mantencion') {
    return 'tarjeta-alerta-mantencion';
  } else if (tipo === 'reparacion') {
    return 'tarjeta-alerta-reparacion';
  } else {
    return 'tarjeta-alerta-reposicion';
  }
}

// iconoPorTipo
// Devuelve un símbolo/icono para identificar visualmente el tipo de alerta.
function iconoPorTipo(tipo: TipoAlerta): string {
  if (tipo === 'mantencion') {
    return '🔧';
  } else if (tipo === 'reparacion') {
    return '⚠️';
  } else {
    return '📦';
  }
}

// Componente TarjetaAlerta
// Recibe una alerta como prop y la muestra en formato de tarjeta.
// Usamos <Link> de React Router (y no <a href>) para cambiar de página
// sin recargar la app ni volver a pedir los datos al back.
function TarjetaAlerta(props: PropsTarjetaAlerta) {
  const alerta = props.alerta;

  return (
    <Link to={'/inventario/' + alerta.recursoId} className="tarjeta-alerta-enlace">
    <article className={`tarjeta-alerta ${clasePorTipo(alerta.tipo)}`}>
      <header className="tarjeta-alerta-header">
        <span className="tarjeta-alerta-badge">
          {iconoPorTipo(alerta.tipo)} {textoTipoAlerta(alerta.tipo)}
        </span>
        <span className="tarjeta-alerta-fecha">{alerta.fecha}</span>
      </header>

      <p className="tarjeta-alerta-mensaje">{alerta.mensaje}</p>

      <footer className="tarjeta-alerta-footer">
        <span className="tarjeta-alerta-ubicacion">
          Ubicación: <strong>{alerta.codigoUbicacion}</strong> (Sala {alerta.salaCodigo})
        </span>
        <span className="tarjeta-alerta-ver">Ver recurso →</span>
      </footer>
    </article>
    </Link>
  );
}

export default TarjetaAlerta;
