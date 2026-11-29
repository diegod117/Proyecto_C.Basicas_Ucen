# 2026-11-29 — D34: tests Jest de utils comunes (EVA3, D5) (Diego)

**HU trabajada:** tarea D5 de `docs/plan-eva3.md` (HU-01, RF-02, HU-13, CA-13.3, HU-10, HU-03). Rama: `test/d5-utils`.

**Qué se hizo:** 12 tests nuevos en 3 archivos, al lado del archivo que prueban, con el mismo patrón de J10 y D4 (ts-jest, apoyo en `src/tests/`). No se cambió código de la app.
- `src/utils/paginacion.test.ts` (4): el total de páginas redondea hacia arriba, con la lista vacía hay 1 página, la última página trae solo lo que sobra y una página fuera de rango viene vacía (CA-01.3).
- `src/utils/filtrosInventario.test.ts` (5): el buscador ignora mayúsculas, tildes y espacios; los filtros se combinan; `hayFiltrosActivos`; y el filtro por antigüedad (CA-13.3).
  - No hizo falta `jest.mock`: el archivo solo importa `utils/fechas` y `utils/antiguedad`, que no cargan servicios ni Firebase.
- `src/utils/fechas.test.ts` (3): `obtenerFechaActual` con los ceros a la izquierda, `obtenerFechaHoy` y `formatearFechaApi` (con zona horaria y con fracciones de segundo).
- **Fechas:** los tests que dependen de la hora de hoy **congelan el reloj de Jest** con `jest.useFakeTimers()` y `jest.setSystemTime(new Date(...))`, y lo devuelven con `jest.useRealTimers()` en un `afterEach`.
  - La fecha se arma con la hora local, así no depende de la zona horaria del computador.
  - El filtro por antigüedad usa mediodía (31-10-2026 a las 12:00) para que ninguna zona horaria cambie el día.
- `docs/pruebas.md`: se agregaron las 12 filas de D5 y se quitó "D5: pendiente". En "Tests para la demo" la frase ahora dice "Son de J10 y de D4." (los 4 tests no cambian).

**Verificación:**
- `npm test`: **26 passed** (4 de J10, 10 de D4 y 12 de D5).
- `npm run build` y `npm run lint` sin errores.
- Se corrieron todos los comandos de `docs/pruebas.md` con un script: **30 de 30 OK**. Cada `-t` corre 1 test de 1 archivo.
- `npx jest --listTests` con `paginacion`, `fechas` y `filtrosInventario` lista un solo archivo cada uno.
- `npx jest --randomize` tres veces, con semillas distintas: 26 passed las tres veces.
- Se rompieron dos tests a propósito y se volvieron atrás (no quedó nada en Git):
  - esperar `"2026-3-05 08:07"` falla con Expected/Received;
  - esperar 2 recursos sin filtros (son 3) también falla.

**Pendientes y hallazgos (no se arreglaron):**
1. **CA-01.2:** la línea base dice que los laboratorios se leen desde Configuración, pero `obtenerLaboratorios` los arma desde los recursos. Un laboratorio sin recursos no aparece en el filtro. Queda pendiente de decidir.
2. `obtenerRecursosDePagina` con una página negativa devuelve recursos del final de la lista (`slice` acepta negativos). La pantalla nunca pide una página negativa, así que no se probó.
3. "Más de 2 años" incluye los 2 años justos (`anios >= 2` en `antiguedad.ts`). Está así a propósito y documentado en ese archivo.

**Archivos tocados:** `src/utils/paginacion.test.ts`, `src/utils/filtrosInventario.test.ts`, `src/utils/fechas.test.ts`, `docs/pruebas.md`, `docs/avance/2026-11-29-D34-eva3-tests-utils.md`.
