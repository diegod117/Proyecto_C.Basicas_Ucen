# 2026-11-29 — D32: documentación de los tests (EVA3, D6) (Diego)

**HU trabajada:** tarea D6 de `docs/plan-eva3.md` (criterio "Testing" de la pauta: tests documentados). Ramas: `docs/pruebas` (back) y `docs/pruebas-d6` (front).

**Qué se hizo:**
- Un `docs/pruebas.md` en cada repo. Los dos empiezan con el mismo índice cruzado: back, front, pruebas en el navegador y pruebas de carga (pendiente, M6).
- Al principio de cada uno hay una sección **"Tests para la demo"** con el comando exacto para copiar.
  - Back: permisos por rol, la regla de "nace pendiente", la alerta que desaparece al reponer y la importación que no guarda nada si una fila está mala.
  - Front: el componente `MensajeSinResultados` y dos tests de `pedirApi`. Se actualiza cuando entren D4 y D5.
- **Back** (`inventarioBackend/docs/pruebas.md`):
  - Requisitos: venv, PostgreSQL, el usuario `sgil` con CREATEDB y `--noinput`.
  - Comandos generales (todos, por app, por clase, por test).
  - Una tabla por clase, con el test, qué prueba, qué cubre y el comando para correrlo solo.
  - 51 tests: `usuarios` 11, `inventario` 18 y `incidencias` 22. `reservas` queda pendiente (M1, M2).
  - Se agregó una línea en la sección 7 del README que enlaza al documento.
- **Front** (`docs/pruebas.md`):
  - Los 4 tests de J10, con los comandos `npm test`, `npx jest <archivo>` y `npx jest <archivo> -t "<parte del nombre>"`.
  - Las secciones de Martín (M4) y de Diego (D4, D5) quedan en "Pendiente", con una fila de plantilla.
- Cada persona tiene su sección entre marcadores, como en el README del back. No hay un total escrito a mano, para que dos PR no cambien la misma línea.
- En dos tests de Johann se usó el ID de la línea base, con una nota de que el test trae otro. Su archivo no se tocó.
  - `CrearRecursoTests`: RNF-03 (el test dice RNF-05).
  - `BusquedaSinTildesTests`: RF-02 y HU-01 (el test dice CA-01.2).
- Se verificó con un script que corre **todos** los comandos de los dos documentos, tal como están escritos, contra PostgreSQL local: **76 comandos OK, 0 fallidos** (68 del back y 8 del front).
  - Cada test suelto dice `Ran 1 test`.
  - Cada clase y cada app dan el mismo número que su tabla.
  - `python manage.py test` da `Ran 51 tests` y `npm test` da `4 passed`.

**Pendientes:**
- Probar los comandos también en PowerShell. En esta sesión no se pudo ejecutar PowerShell, así que solo se corrieron con `cmd` y Git Bash.
- `docs/pruebas-carga.md` (M6) todavía no existe: el enlace dice "pendiente".
- En el equipo de Diego, Jest avisa "Haste module naming collision" por la carpeta local `.claude/worktrees/`, que no está en Git. No afecta a los tests.

**Archivos tocados:** back: `docs/pruebas.md`, `README.md`. Front: `docs/pruebas.md`, `docs/avance/2026-11-29-D32-eva3-documentacion-pruebas.md`.
