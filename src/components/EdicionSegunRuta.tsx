// EdicionSegunRuta.tsx
// Lee el id del recurso desde la URL (/inventario/3/editar -> 3) y muestra su
// página de edición. Igual que FichaSegunRuta: si el id no existe, vuelve al
// listado. Si quien entra no es el encargado (ej: escribió la URL a mano),
// vuelve a la ficha, porque solo el encargado edita el inventario (RNF-03).
// Cubre: HU-02 (editar un recurso, EVA3), RNF-03

import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { obtenerRecursoPorId } from '../services/recursosService';
import { useUsuario } from '../context/ContextoUsuario';
import { puedeEditarRecurso } from '../utils/permisos';
import EdicionRecurso from './EdicionRecurso';

interface PropsEdicionSegunRuta {
  // Avisa que se guardó un cambio (viaja hasta App)
  onCambio: () => void;
}

// Componente EdicionSegunRuta
// Recibe: la función para avisar cambios.
// Devuelve: la página de edición, o una redirección.
function EdicionSegunRuta(props: PropsEdicionSegunRuta) {
  const usuario = useUsuario();
  const navegar = useNavigate();
  const parametros = useParams();
  const idRecurso = Number(parametros.idRecurso);
  const recurso = obtenerRecursoPorId(idRecurso);

  if (recurso === undefined) {
    return <Navigate to="/inventario" replace />;
  }
  if (!puedeEditarRecurso(usuario.rol)) {
    return <Navigate to={'/inventario/' + recurso.id} replace />;
  }

  return (
    <EdicionRecurso
      recurso={recurso}
      onVolver={() => navegar('/inventario/' + recurso.id)}
      onCambio={props.onCambio}
    />
  );
}

export default EdicionSegunRuta;
