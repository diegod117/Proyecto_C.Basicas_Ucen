# J56 — Botón "Editar" en cada recurso (datos y cantidades reales)

- **HU:** HU-02 (ficha del recurso), HU-06 (historial), RF-01, RF-08, RF-12, RNF-03
- **Rama:** `feature/editar-recurso`
- **Back:** inventarioBackend #26 (nuevo movimiento `ajuste`)

## Qué se pidió
Al recibir la app, los encargados tienen que verificar cada recurso: qué está bueno o dañado, las
cantidades reales, la categoría, etc. Cada recurso necesita un mini botón "Editar".

## Decisión
Las cantidades no se editan directo (el back las bloquea en `PATCH /api/recursos/`) para que todo
cambio quede en el historial. Se agregó en el back el movimiento **"Ajuste de inventario"**: el
encargado escribe cuántas hay en cada estado y un motivo, y el historial guarda las cantidades de
antes y de después. Los datos descriptivos sí se editan con `PATCH`.

## Cambio
- **Botón "Editar"** (solo encargado, `puedeEditarRecurso`): mini botón en la cabecera de cada
  tarjeta del inventario (no abre la ficha, `stopPropagation`) y botón en la ficha.
- **Página `/inventario/<id>/editar`** (`EdicionSegunRuta` → `EdicionRecurso`):
  - `FormularioDatosRecurso`: nombre, categoría (solo las que se manejan igual: con o sin n° de
    serie), fecha de adquisición, stock mínimo, marca, proveedor, n° de serie y observación →
    `editarRecurso` (recursosService, `PATCH`).
  - `FormularioAjusteCantidades`: un campo por estado con la cantidad de hoy, total nuevo y motivo →
    `ajustarCantidades` (movimientosService, `POST /api/movimientos/` tipo `ajuste`).
  - En equipos e instrumentos (con unidades) se muestra un aviso: el estado se cambia por unidad en
    la ficha.
  - La ubicación se sigue cambiando en la ficha ("Cambiar ubicación"), porque tiene su propio registro.
- **Historial:** `DetalleCambioHistorial` muestra "Ajuste de inventario: <antes> → <después>".
- Reglas puras en `utils/editarRecurso.ts` (mismas validaciones del back).
- Tests: `editarRecurso.test.ts` (8), `FormularioAjusteCantidades.test.tsx` (3),
  `TarjetaRecurso.test.tsx` (3). `docs/pruebas.md` (sección Johann) suma también los de J54 y J55.

## Verificación
`npx jest` (75 OK), `npm run build` y `npm run lint` sin errores.
