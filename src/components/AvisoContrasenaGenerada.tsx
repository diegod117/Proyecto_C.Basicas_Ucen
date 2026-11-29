// AvisoContrasenaGenerada.tsx
// Recuadro que muestra UNA sola vez la contraseña generada al azar para un
// usuario (al crearlo o al apretar "Generar contraseña nueva"). El encargado
// la anota y se la entrega a la persona, porque Django no envía correos.
// La contraseña no se guarda en ninguna parte: al cerrar el recuadro, al
// generar otra o al salir de la página, desaparece.
// Usa los estilos de SeccionUsuarios.css.
// Cubre: HU-15, RF-14 (CA-15.2, con el cambio decidido por Johann en J9)

// Lo que se muestra: de quién es y cuál es la contraseña
export interface DatosContrasenaGenerada {
  correo: string;
  contrasena: string;
}

interface PropsAvisoContrasenaGenerada {
  datos: DatosContrasenaGenerada;
  // true si la contraseña es la del mismo encargado conectado
  esPropia: boolean;
  // Función de la sección para cerrar el aviso
  onCerrar: () => void;
}

// Componente AvisoContrasenaGenerada
// Recibe: el correo y la contraseña, si es la propia y la función para cerrar.
// Devuelve: el recuadro con la contraseña y el botón "Ya la anoté".
function AvisoContrasenaGenerada(props: PropsAvisoContrasenaGenerada) {
  return (
    <div className="usuarios-aviso-contrasena">
      <p>
        Contraseña de <strong>{props.datos.correo}</strong>:
      </p>
      <p className="usuarios-contrasena">{props.datos.contrasena}</p>
      {props.esPropia && (
        <p>
          <strong>Es TU contraseña.</strong> Tu sesión sigue abierta, pero la próxima vez entras con
          esta.
        </p>
      )}
      {!props.esPropia && <p>Anótala y entrégasela a la persona.</p>}
      <p className="texto-secundario">No se volverá a mostrar: anótala antes de cerrar este aviso.</p>
      <button type="button" className="boton-secundario usuarios-boton" onClick={props.onCerrar}>
        Ya la anoté
      </button>
    </div>
  );
}

export default AvisoContrasenaGenerada;
