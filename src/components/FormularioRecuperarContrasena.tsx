// FormularioRecuperarContrasena.tsx
// Aviso de "¿Olvidaste tu contraseña?".
// Antes Firebase enviaba un correo con un enlace para crear una contraseña
// nueva. Desde la EVA3 las cuentas están en Django, que no tiene ese envío
// de correos: la contraseña la cambia el encargado del sistema (desde el
// panel de administración de Django). Por eso aquí solo se explica qué hacer.
// Se muestra en la página de ingreso, en el mismo lugar del formulario
// normal, con las mismas clases login-* de FormularioIngreso.css.
// Cubre: inicio de sesión (sección 3.4 de requerimientos), EVA3 (J7)

import './FormularioRecuperarContrasena.css';

interface PropsFormularioRecuperarContrasena {
  // Función de FormularioIngreso para volver al formulario de inicio de sesión
  onVolver: () => void;
}

// Componente FormularioRecuperarContrasena
// Recibe: la función para volver al login.
// Devuelve: el aviso con los pasos para recuperar la contraseña.
function FormularioRecuperarContrasena(props: PropsFormularioRecuperarContrasena) {
  return (
    <div className="login-formulario">
      <h2 className="login-titulo">Recuperar contraseña</h2>

      <p className="recuperar-exito">
        Pídele al encargado del laboratorio que te asigne una contraseña nueva.
        Después podrás entrar con tu mismo correo.
      </p>

      {/* type="button": es un botón común, no envía ningún formulario */}
      <button type="button" className="login-enlace" onClick={props.onVolver}>
        ← Volver al inicio de sesión
      </button>
    </div>
  );
}

export default FormularioRecuperarContrasena;
