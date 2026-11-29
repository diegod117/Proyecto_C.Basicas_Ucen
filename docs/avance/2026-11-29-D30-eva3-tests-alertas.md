# 2026-11-29 — D30: tests de /api/alertas/ en el back (EVA3, D2) (Diego)

**HU trabajada:** tarea D2 de `docs/plan-eva3.md` (HU-05, HU-09, RF-04). Repo del back (`inventarioBackend`), rama `test/alertas`.

**Qué se hizo:**
- `incidencias/tests.py`: 2 clases nuevas, con 10 tests y el mismo estilo de D1 (`APITestCase`, datos en `setUpTestData`, `force_authenticate`). No se usan fixtures.
  - `AlertasTests` (7 tests, como encargado). Los datos son un multímetro con una unidad dañada, una en mantención y una disponible; guantes con 3 de mínimo 5; alcohol con 20 de mínimo 5; y un mesón con 0 disponibles y sin stock mínimo.
    - Los guantes (bajo el mínimo) aparecen en `?tipo=reposicion`, con `stock_actual` 3, `stock_minimo` 5 y `cantidad_afectada` 2 (HU-09).
    - El alcohol (sobre el mínimo) no aparece.
    - El mesón no aparece: sin stock mínimo no hay reposición.
    - La unidad dañada da una alerta de reparación y la que está en mantención, una de mantención (CA-05.2).
    - Sin filtro, `count` es 3: una alerta por recurso y tipo, sin duplicar (CA-05.1, CA-09.4).
    - Al guardar 10 guantes disponibles (`save()`), la alerta de reposición desaparece sola (CA-05.3).
    - Un tipo mal escrito (`?tipo=reposision`) responde 400.
  - `PermisosAlertasTests` (3 tests): el departamento ve las alertas (200); el docente (CA-05.4) y quien no tiene sesión reciben 403.
- No se cambió código de la app: solo el archivo de tests.
- Se probó con PostgreSQL local: `python manage.py test --noinput` corrió 48 tests en verde (38 de antes y 10 nuevos).

**Cómo correr los tests** (en `inventarioBackend`, con el `venv` activado):
- Las alertas: `python manage.py test incidencias.tests.AlertasTests` y `python manage.py test incidencias.tests.PermisosAlertasTests`
- Un solo test: `python manage.py test incidencias.tests.AlertasTests.test_insumo_bajo_el_stock_minimo_aparece`
- Toda la app: `python manage.py test incidencias`. Agregar `--noinput` si quedó una `test_sgil_db` de una corrida cortada.

**Hallazgos (no se arreglaron; quedan pendientes para decidir):**
1. `incidencias/alertas.py` mira solo `recurso.stock_minimo`, no `categoria.usa_stock_minimo`. Un recurso de una categoría sin stock mínimo que tenga `stock_minimo` igual genera reposición. El front (`utils/alertas.ts`) hace lo mismo. Además, `stock_minimo = 0` nunca da alerta.
2. La regla es `disponible <= stock_minimo`: estar justo en el mínimo también da alerta, pero HU-09 dice "cuando un insumo **baje** de su stock mínimo". El front también usa `<=`. No se escribió un test para ese caso, para no dar la regla por buena.
3. **Para D3 — falta "fecha y origen" (CA-05.2):** la línea base pide que cada alerta indique recurso, tipo, **fecha y origen**, pero el JSON de `/api/alertas/` no trae fecha ni origen. Solo trae tipo, recurso, sala, ubicación, cantidades y mensaje. Hay que decidir si el back los agrega o qué muestra el front cuando conecte las alertas en D3.

**Archivos tocados:** `incidencias/tests.py` (back), `docs/avance/2026-11-29-D30-eva3-tests-alertas.md` (front).
