// SeccionUsuarios.tsx
// Sección "Usuarios" de la página Configuración (solo el encargado, CA-15.1):
// lista los usuarios con su rol y estado, permite cambiar el rol, desactivar o
// activar, generar una contraseña nueva y agregar usuarios nuevos. La
// contraseña generada al azar se muestra UNA vez (Django no envía correos).
// Los usuarios se descargan aquí (y no al iniciar sesión) porque solo el
// encargado puede leer la lista completa (/api/usuarios/).
// Usa los estilos de PaginaConfiguracion.css y SeccionUsuarios.css.
// Cubre: HU-15, RF-14 (CA-15.1 a CA-15.3), RNF-03, EVA3 J9

import { useState, useEffect } from 'react';
import type { RolUsuario } from '../types/Usuario';
import { useUsuario } from '../context/ContextoUsuario';
import {
  cargarUsuarios,
  obtenerUsuarios,
  modificarUsuario,
  generarContrasenaNueva,
} from '../services/usuariosService';
import { armarPreguntaContrasenaNueva } from '../utils/contrasenas';
import FormularioNuevoUsuario from './FormularioNuevoUsuario';
import TablaUsuarios from './TablaUsuarios';
import AvisoContrasenaGenerada from './AvisoContrasenaGenerada';
import type { DatosContrasenaGenerada } from './AvisoContrasenaGenerada';
import './SeccionUsuarios.css';

// Componente SeccionUsuarios
// No recibe props: el usuario conectado lo lee con useUsuario().
// Devuelve la tarjeta con la tabla y el formulario.
function SeccionUsuarios() {
  const usuarioActual = useUsuario();
  const [estadoCarga, setEstadoCarga] = useState<'cargando' | 'listo' | 'error'>('cargando');
  // Mensaje del último cambio: esError dice si se muestra en rojo o en verde
  const [mensaje, setMensaje] = useState('');
  const [esError, setEsError] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  // Contraseña recién generada (null = no hay aviso). Solo vive en este
  // estado: al cerrar el aviso o salir de la página se pierde.
  const [aviso, setAviso] = useState<DatosContrasenaGenerada | null>(null);
  // El valor no se usa: solo sirve para que React vuelva a dibujar la tabla
  // después de agregar o modificar un usuario (la lista vive en el servicio)
  const [, setCambios] = useState(0);

  // Al aparecer la sección se descarga la lista (el [] hace que sea una sola vez)
  useEffect(() => {
    async function descargar() {
      try {
        await cargarUsuarios();
        setEstadoCarga('listo');
      } catch (error) {
        console.error('Error al cargar los usuarios:', error);
        setEstadoCarga('error');
      }
    }
    descargar();
  }, []);

  // mostrar: deja el mensaje en pantalla y redibuja la tabla
  function mostrar(texto: string, error: boolean) {
    setMensaje(texto);
    setEsError(error);
    setCambios((anterior) => anterior + 1);
  }

  // agregado: el formulario avisa que creó un usuario; se muestra su contraseña
  function agregado(texto: string, correo: string, contrasena: string) {
    setAviso({ correo: correo, contrasena: contrasena });
    mostrar(texto, false);
  }

  // cambiarRol / cambiarActivo
  // Reciben el correo del usuario y el valor nuevo. Llaman al servicio y
  // muestran el resultado. El servicio revisa que quede un encargado activo.
  async function cambiarRol(correo: string, rol: RolUsuario) {
    setOcupado(true);
    const error = await modificarUsuario(correo, { rol: rol });
    setOcupado(false);
    mostrar(error === '' ? 'Rol cambiado. La persona lo verá al recargar la página.' : error, error !== '');
  }

  async function cambiarActivo(correo: string, activo: boolean) {
    setOcupado(true);
    const error = await modificarUsuario(correo, { activo: activo });
    setOcupado(false);
    const exito = activo ? 'Usuario activado.' : 'Usuario desactivado: ya no puede iniciar sesión.';
    mostrar(error === '' ? exito : error, error !== '');
  }

  // generarContrasena
  // Recibe el correo del usuario. Primero pide confirmar (window.confirm muestra
  // una ventana con Aceptar y Cancelar) y después genera y muestra la contraseña.
  async function generarContrasena(correo: string) {
    if (!window.confirm(armarPreguntaContrasenaNueva(correo, correo === usuarioActual.correo))) {
      return;
    }
    setAviso(null);
    setOcupado(true);
    const resultado = await generarContrasenaNueva(correo);
    setOcupado(false);
    if (resultado.ok) {
      setAviso({ correo: correo, contrasena: resultado.contrasena });
    }
    mostrar(resultado.mensaje, !resultado.ok);
  }

  return (
    <article className="configuracion-tarjeta">
      <h3 className="configuracion-titulo">Usuarios ({obtenerUsuarios().length})</h3>

      {estadoCarga === 'cargando' && <p className="texto-secundario">Cargando usuarios...</p>}
      {estadoCarga === 'error' && (
        <p className="configuracion-error">No se pudieron cargar los usuarios. Revisa tu conexión.</p>
      )}
      {estadoCarga === 'listo' && (
        <TablaUsuarios
          usuarios={obtenerUsuarios()}
          correoActual={usuarioActual.correo}
          ocupado={ocupado}
          onCambiarRol={cambiarRol}
          onCambiarActivo={cambiarActivo}
          onGenerarContrasena={generarContrasena}
        />
      )}

      {/* El formulario solo aparece cuando la lista cargó: si no, la revisión de
          correos repetidos vería una lista vacía y dejaría repetir un usuario */}
      {estadoCarga === 'listo' && (
        <>
          <h4 className="usuarios-subtitulo">Agregar usuario</h4>
          <p className="texto-secundario usuarios-ayuda">
            Se genera una contraseña al azar que se muestra una sola vez: anótala y entrégasela.
          </p>
          <FormularioNuevoUsuario onAgregado={agregado} />
        </>
      )}

      {mensaje !== '' && esError && <p className="configuracion-error">{mensaje}</p>}
      {mensaje !== '' && !esError && <p className="configuracion-exito">{mensaje}</p>}
      {aviso !== null && (
        <AvisoContrasenaGenerada
          datos={aviso}
          esPropia={aviso.correo === usuarioActual.correo}
          onCerrar={() => setAviso(null)}
        />
      )}
    </article>
  );
}

export default SeccionUsuarios;
