// Reserva.ts
// Define cómo es una reserva que hace un docente sobre un recurso.
// Cubre: RF-03, HU-03 (formulario de reserva), y sirve de base para
//        HU-07 (calcular disponibilidad por horario) y HU-08 (evitar choques)

// ------------------------------------------------------------------
// Reserva
// ------------------------------------------------------------------
// Una reserva dice: "este docente usará X unidades de este recurso,
// tal día, entre tal hora y tal hora".
// Con la lista de reservas podremos calcular cuántas unidades quedan
// libres en un horario (HU-07) y bloquear reservas que se pasen (HU-08).
export interface Reserva {
  id: number;

  // En vez de copiar todo el recurso dentro de la reserva,
  // guardamos solo su "id". Así, si el recurso cambia de nombre o ubicación,
  // la reserva sigue apuntando al recurso correcto.
  recursoId: number;

  // Por ahora es el nombre del docente. Cuando exista el inicio de sesión
  // con roles (pendiente en el punto 3.4 de los requerimientos) podría cambiar.
  docente: string;

  // Fechas y horas como texto (string) porque así las entregan los
  // <input type="date"> y <input type="time"> del navegador.
  fecha: string; // formato "AAAA-MM-DD", ej: "2026-10-08"
  horaInicio: string; // formato "HH:MM", ej: "10:00"
  horaFin: string; // formato "HH:MM", ej: "11:30"

  cantidad: number; // cuántas unidades se reservan
  asignatura: string; // ej: "Física I"
  sala: string; // ej: "B302"
}

// ------------------------------------------------------------------
// Estado de una reserva según la hora
// ------------------------------------------------------------------
// No se guarda en la base de datos: se calcula cada vez comparando la fecha y
// las horas de la reserva con la hora actual (ver utils/estadoReserva.ts).
//   - 'programada': todavía no empieza
//   - 'en_curso':   está pasando ahora; sus unidades no están en el laboratorio
//   - 'realizada':  ya terminó; queda en el historial y las unidades vuelven
export type EstadoReserva = 'programada' | 'en_curso' | 'realizada';

// ------------------------------------------------------------------
// ReservaApi (EVA3, M3)
// ------------------------------------------------------------------
// Así llega una reserva desde GET/POST/PATCH /api/reservas/.
// Los nombres van en snake_case porque así los entrega Django;
// adaptadorReserva.ts la convierte al tipo Reserva de arriba.
export interface ReservaApi {
  id: number;
  recurso: number;
  docente?: string;
  docente_nombre?: string;
  fecha: string; // formato "AAAA-MM-DD"
  hora_inicio: string; // formato "HH:MM:SS" o "HH:MM"
  hora_fin: string; // formato "HH:MM:SS" o "HH:MM"
  cantidad: number;
  asignatura: string;
  sala?: string;
  sala_codigo?: string;
  cancelada?: boolean;
  estado?: string;
}

// ------------------------------------------------------------------
// DisponibilidadApi (EVA3, M3)
// ------------------------------------------------------------------
// Respuesta de GET /api/disponibilidad/ para un recurso, fecha y horario.
export interface DisponibilidadApi {
  disponibles?: number;
  disponible?: number;
}
