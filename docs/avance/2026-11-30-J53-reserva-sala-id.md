# J53 — Corregir error al guardar una reserva (sala como id)

- **HU:** HU-03 (crear reserva), RF-03
- **Rama:** `fix/hu-03-reserva-sala-id`

## Problema
Al confirmar una reserva, el back respondía 400:
`sala: Tipo incorrecto. Se esperaba valor de clave primaria y se recibió str.`
El formulario guarda la sala por su código (`"B206"`), y `agregarReserva` lo enviaba tal cual;
el back (`ReservaSerializer`) pide el **id** de la sala. Pasaba en local y en Vercel.

## Cambio
- `services/reservasService.ts`: `agregarReserva` convierte el código en id con `buscarIdSala`
  (de `configuracionService`) y envía `null` si no hay sala (es opcional en el back).
  Ya no envía `docente`: el back lo ignora y pone al usuario conectado (`perform_create`).
- `services/reservasService.test.ts`: revisa que el POST lleve `sala: <id>` y no lleve `docente`.
- `components/FormularioReserva.test.tsx`: el mock de `configuracionService` agrega `buscarIdSala`.

## Verificación
`npx jest` (51 OK), `npm run build` y `npm run lint` sin errores.
