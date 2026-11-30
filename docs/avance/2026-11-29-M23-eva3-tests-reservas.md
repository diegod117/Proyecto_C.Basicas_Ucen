# 2026-11-29 — M23: tests Jest de reservas (EVA3, M4) (Martín)

**HU trabajada:** tarea M4 de `docs/plan-eva3.md` (HU-03, HU-07, HU-08, RF-03, RNF-03). Rama: `test/m4-reservas`.

**Qué se hizo:** 11 tests nuevos en 5 archivos, usando `jest.useFakeTimers()` para fechas/horas y `fetch` simulado con `jest.fn()`:
- `src/utils/disponibilidad.test.ts` (3): `validarCamposReserva` (error por hora de fin y caso válido) y `seCruzanHorarios` (solapamiento y días distintos).
- `src/utils/estadoReserva.test.ts` (2): `obtenerEstadoReserva` con reloj fijo (`programada`, `en_curso`, `realizada`) y `textoEstadoReserva`.
- `src/services/adaptadorReserva.test.ts` (1): `convertirReserva` transforma snake_case de Django a `Reserva` y recorta `HH:MM:SS` a `HH:MM`.
- `src/services/reservasService.test.ts` (3): `cargarReservas` paginado omitiendo canceladas, `consultarDisponibilidad` contra `/api/disponibilidad/`, `agregarReserva` (`POST`) y `cancelarReserva` (`PATCH`).
- `src/components/FormularioReserva.test.tsx` (2): validación sin recurso y envío completo por `fetch` simulado con `ContextoUsuario.Provider`.
- `docs/pruebas.md`: se completó la sección 3.2 (Martín) con los 11 tests y sus comandos individuales.

**Verificación:**
- `npm test`, `npm run build` y `npm run lint` sin errores.

**Archivos tocados:** `src/utils/disponibilidad.test.ts`, `src/utils/estadoReserva.test.ts`, `src/services/adaptadorReserva.test.ts`, `src/services/reservasService.test.ts`, `src/components/FormularioReserva.test.tsx`, `docs/pruebas.md`, `docs/avance/2026-11-29-M23-eva3-tests-reservas.md`.
