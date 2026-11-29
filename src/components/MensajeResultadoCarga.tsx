// MensajeResultadoCarga.tsx
// Mensaje final de la carga: "X recursos cargados, Y con errores". Avisa que
// el historial de los recursos importados empieza vacío (el back todavía no
// registra el "alta"). Si una tanda falló, lo explica con el mensaje del back.
// Usa los estilos de PaginaCargaExcel.css.
// Cubre: HU-16, RF-15 (CA-16.3)

import { Link } from 'react-router-dom';
import type { ResultadoGuardado } from '../types/Importacion';

// Lo que necesita el mensaje: el resultado de guardar y las filas que no se cargaron
export interface DatosResultadoCarga {
  guardado: ResultadoGuardado;
  conError: number; // filas que tenían error en la vista previa
  sinGuardar: number; // filas válidas que no se alcanzaron a guardar
}

interface PropsMensajeResultadoCarga {
  datos: DatosResultadoCarga;
}

// Componente MensajeResultadoCarga
// Recibe: los datos del resultado.
// Devuelve: el recuadro con el mensaje final.
function MensajeResultadoCarga(props: PropsMensajeResultadoCarga) {
  const datos = props.datos;
  const guardado = datos.guardado;

  return (
    <div className="carga-tarjeta">
      <h3 className="carga-subtitulo">
        {guardado.guardados} recursos cargados, {datos.conError} con errores
      </h3>
      {guardado.guardados > 0 && (
        <p>
          Cada recurso quedó &quot;disponible&quot;. El historial de estos recursos empieza vacío (el
          servidor todavía no registra el alta).
        </p>
      )}
      {guardado.fallo && (
        <>
          <p className="carga-error">
            La carga se detuvo: el servidor rechazó una tanda y ninguno de sus recursos se guardó. Ya
            quedaron guardados {guardado.guardados} recursos; al volver a subir la planilla, esos
            aparecen como &quot;Ya está cargado&quot;. Quedaron {datos.sinGuardar} recursos sin guardar.
          </p>
          <p className="carga-error">Detalle: {guardado.mensajeError}</p>
        </>
      )}
      <Link to="/inventario">Ver el inventario</Link>
    </div>
  );
}

export default MensajeResultadoCarga;
