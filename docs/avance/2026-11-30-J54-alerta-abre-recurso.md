# J54 — Presionar una alerta abre la ficha de su recurso

- **HU:** HU-05 (panel de alertas), HU-02 (ficha del recurso)
- **Rama:** `feature/hu-05-alerta-abre-recurso`

## Qué se pidió
En el panel de alertas, presionar una alerta debe llevar inmediatamente al recurso que la tiene.

## Cambio
- `components/TarjetaAlerta.tsx`: toda la tarjeta queda dentro de un `<Link>` de React Router a
  `/inventario/<recursoId>` (la misma ruta de la ficha, `FichaSegunRuta`). Se agrega la pista
  "Ver recurso →" en el pie.
- `components/TarjetaAlerta.css`: el enlace no se subraya ni cambia de color, se estira en la
  grilla y se marca con un borde al llegar con Tab.
- `tests/configuracionJest.ts`: agrega `TextEncoder`/`TextDecoder` (jsdom no los trae y React
  Router 7 los necesita para cargarse en los tests).
- `components/TarjetaAlerta.test.tsx`: la tarjeta va dentro de `MemoryRouter` y un test nuevo
  revisa que el enlace apunte a `/inventario/7`.

## Verificación
`npx jest` (52 OK), `npm run build` y `npm run lint` sin errores.
