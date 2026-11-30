# 2026-11-29 — M22: servicio de reservas contra la API de Django (EVA3, M3) (Martín)

**HU trabajada:** tarea M3 de `docs/plan-eva3.md` (HU-03, HU-07, RF-03, RNF-03). Rama: `feature/eva3-m3-reservas-api`.

**Qué se hizo:**
- `src/types/Reserva.ts`: se agregaron `ReservaApi` y `DisponibilidadApi` para tipar las respuestas snake_case de Django.
- `src/services/adaptadorReserva.ts` (nuevo): `convertirReserva` transforma `ReservaApi` al tipo `Reserva` del front y recorta las horas de `"HH:MM:SS"` a `"HH:MM"`.
- `src/services/reservasService.ts`: se reemplazó Firestore por `pedirApi` y `pedirTodasLasPaginas` contra `/api/reservas/` y `/api/disponibilidad/`.
  - `cargarReservas` junta todas las páginas y descarta reservas canceladas.
  - `consultarDisponibilidad` consulta `GET /api/disponibilidad/` con recurso, fecha y horario.
  - `agregarReserva` envía `POST /api/reservas/` en snake_case y guarda la reserva devuelta en memoria.
  - `cancelarReserva` envía `PATCH /api/reservas/{id}/` con `{ cancelada: true }` y la quita de memoria.
  - Se agregó `vaciarReservas` para limpiar la copia en memoria en los tests.

**Verificación:**
- `npm run build` y `npm run lint` sin errores ni advertencias.

**Archivos tocados:** `src/types/Reserva.ts`, `src/services/adaptadorReserva.ts`, `src/services/reservasService.ts`, `docs/avance/2026-11-29-M22-eva3-reservas-api.md`.
