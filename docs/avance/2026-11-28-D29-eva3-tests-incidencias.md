# 2026-11-28 — D29: tests de incidencias en el back (EVA3, D1) (Diego)

**HU trabajada:** tarea D1 de `docs/plan-eva3.md` (HU-04, HU-10, RNF-03). Repo del back (`inventarioBackend`), rama `test/incidencias`.

**Qué se hizo:**
- `incidencias/tests.py` (antes vacío): 12 tests con `APITestCase` (hereda de `TestCase` de Django), en 3 clases. Los datos se crean en `setUpTestData` (sin fixtures) y cada test entra con `force_authenticate`.
  - `RegistrarIncidenciaTests` (POST `/api/incidencias/`): el encargado registra y recibe 201. La incidencia nace "pendiente" aunque el POST diga "resuelta" (CA-04.3). `registrada_por` y `fecha` los pone el sistema aunque se mande otro usuario (HU-10). Registrarla no cambia el estado de la unidad (CA-04.3). El docente y quien no tiene sesión reciben 403.
  - `EstadoIncidenciaTests` (PATCH `/api/incidencias/{id}/`): el docente no puede cambiar el estado ni ver la incidencia (403). El encargado la avanza de pendiente a en revisión (200). Una resuelta no puede volver a pendiente (400).
  - `DepartamentoIncidenciasTests`: el departamento lista y ve el detalle (200), pero no registra ni cambia el estado (403).
- No se cambió código de la app: solo el archivo de tests.
- Se probó con PostgreSQL local (usuario `sgil`, que tiene permiso CREATEDB para crear `test_sgil_db`): `python manage.py test --noinput` corrió 38 tests en verde (26 que ya había y 12 nuevos).

**Cómo correr los tests** (en `inventarioBackend`, con el `venv` activado):
- Toda la app: `python manage.py test incidencias`
- Una clase: `python manage.py test incidencias.tests.EstadoIncidenciaTests`
- Un solo test: `python manage.py test incidencias.tests.EstadoIncidenciaTests.test_docente_no_puede_cambiar_el_estado_403`
- Si quedó una `test_sgil_db` de una corrida cortada, agregar `--noinput` para que la borre sin preguntar.

**Hallazgos (no se arreglaron; quedan pendientes para decidir):**
1. **RNF-06:** la línea base dice que las incidencias no se pueden modificar desde la app, pero el back deja que el encargado cambie con PUT/PATCH cualquier campo (descripción, recurso, unidad, afectados, docente presente), no solo el estado. Solo `fecha` y `registrada_por` son de solo lectura. Pendiente: decidir si se limita el PATCH al estado (sería un cambio en `incidencias/serializers.py`).
2. No se puede pasar directo de "pendiente" a "resuelta": hay que pasar por "en revisión" (`TRANSICIONES_VALIDAS`). Hay que tenerlo en cuenta en D3, si el front muestra "Resolver" en una incidencia pendiente.
3. El `CLAUDE.md` del back está desactualizado: todavía dice EVA2 y MySQL.

**Archivos tocados:** `incidencias/tests.py` (back), `docs/avance/2026-11-28-D29-eva3-tests-incidencias.md` (front).
