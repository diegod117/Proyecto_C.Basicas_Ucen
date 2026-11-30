# 2026-11-29 — D33: tests Jest de incidencias y alertas (EVA3, D4) (Diego)

**HU trabajada:** tarea D4 de `docs/plan-eva3.md` (HU-04, HU-05, HU-09, HU-10, RF-04, RF-05). Rama: `test/d4-incidencias-alertas`.

**Qué se hizo:** 10 tests nuevos en 5 archivos, al lado del archivo que prueban. Siguen el mismo patrón de J10: `config.ts` y los `.css` se simulan en `src/tests/`, `fetch` se simula con `jest.fn()` y los eventos se disparan con `fireEvent`. No se cambió código de la app.
- `src/utils/alertas.test.ts` (1): `textoTipoAlerta` da el texto de cada tipo.
- `src/services/alertasService.test.ts` (3), con `fetch` simulado:
  - `convertirAlerta` arma el id y copia los datos;
  - `cargarAlertas` pide la página 2 y reemplaza la lista;
  - con 403 (docente) deja la lista vacía (CA-05.4).
- `src/services/adaptadorIncidencia.test.ts` (2): `convertirIncidencia` pasa de snake_case al tipo del front (con la fecha fija `2026-10-01T11:25:00-03:00`, que queda `2026-10-01 11:25`) y deja como `undefined` o `''` los datos que vienen vacíos.
- `src/components/TarjetaAlerta.test.tsx` (1): muestra el tipo, el mensaje, la fecha, la ubicación y la clase de color.
- `src/components/FormularioIncidencia.test.tsx` (3):
  - con afectados y sin detalle avisa, no registra y conserva lo escrito (CA-04.4);
  - con los datos completos llama a `agregarIncidencia` con el id del docente;
  - si Django rechaza los datos, muestra su mensaje.
  - Se simulan `recursosService`, `incidenciasService` y `utils/inventario` con `jest.mock`, para no llamar al back ni cargar Firebase.
- `docs/pruebas.md`:
  - la sección de Diego tiene las 10 filas con su comando, y se borró la fila de plantilla (D5 queda pendiente);
  - "Tests para la demo" suma como cuarto el de `FormularioIncidencia` ("falta el detalle").

**Verificación:**
- `npm test`: **14 passed** (4 de J10 y 10 de D4).
- `npm run build` y `npm run lint` sin errores. El build no revisa los tests; los tipos de los tests los revisa `ts-jest` al correr `npm test`.
- Se corrieron todos los comandos de `docs/pruebas.md` con un script: **18 de 18 OK**. Cada `-t` corre 1 test de 1 archivo.
- Se rompieron dos tests a propósito y se volvieron atrás (no quedó nada en Git):
  - `'Reposición'` sin tilde: falla con "Expected / Received";
  - esperar que `agregarIncidencia` sí se llame: falla con "Received number of calls: 0".

**Archivos tocados:** `src/utils/alertas.test.ts`, `src/services/alertasService.test.ts`, `src/services/adaptadorIncidencia.test.ts`, `src/components/TarjetaAlerta.test.tsx`, `src/components/FormularioIncidencia.test.tsx`, `docs/pruebas.md`, `docs/avance/2026-11-29-D33-eva3-tests-incidencias-alertas.md`.
