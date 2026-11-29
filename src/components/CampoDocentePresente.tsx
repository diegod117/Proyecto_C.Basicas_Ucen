// CampoDocentePresente.tsx
// Lista desplegable para elegir el docente que estaba presente cuando ocurrió
// la incidencia. Django guarda el docente por su id, por eso ya no es un texto
// libre: los docentes activos se piden al back (GET /api/usuarios/).
// Usa los estilos de FormularioIncidencia.css (.campo-formulario).
// Cubre: HU-04, RF-05 (docente presente), EVA3 (D3)

import { useState, useEffect } from 'react';
import type { OpcionDocente } from '../types/Incidencia';
import { cargarDocentes } from '../services/incidenciasService';

interface PropsCampoDocentePresente {
  // id del docente elegido, como texto (así lo entrega un <select>), o '' si no se elige
  valor: string;
  onCambiar: (idDocente: string) => void;
}

// Componente CampoDocentePresente
// Recibe: el docente elegido y la función para cambiarlo.
// Devuelve: la lista de docentes y, si hace falta, un aviso debajo.
function CampoDocentePresente(props: PropsCampoDocentePresente) {
  // Lista de docentes que llegó del back (parte vacía mientras se pide)
  const [docentes, setDocentes] = useState<OpcionDocente[]>([]);
  // Aviso debajo de la lista ('' = no se muestra nada)
  const [aviso, setAviso] = useState('Cargando docentes...');

  // Con el arreglo vacío [] se ejecuta una sola vez, al aparecer el formulario.
  // Un useEffect no puede ser async, así que se crea una función async adentro.
  useEffect(() => {
    async function pedirDocentes() {
      try {
        const lista = await cargarDocentes();
        setDocentes(lista);
        if (lista.length === 0) {
          setAviso('No hay docentes activos registrados.');
        } else {
          setAviso('');
        }
      } catch (error) {
        console.error('Error al cargar los docentes:', error);
        setAviso('No se pudo cargar la lista de docentes. Revise su conexión.');
      }
    }
    pedirDocentes();
  }, []);

  return (
    <div className="campo-formulario">
      <label htmlFor="campo-docente">Docente presente</label>
      <select
        id="campo-docente"
        value={props.valor}
        onChange={(evento) => props.onCambiar(evento.target.value)}
      >
        <option value="">-- Seleccione un docente --</option>
        {docentes.map((docente) => (
          <option key={docente.id} value={docente.id}>
            {docente.nombre}
          </option>
        ))}
      </select>
      {aviso !== '' && <p className="texto-secundario">{aviso}</p>}
    </div>
  );
}

export default CampoDocentePresente;
