# 2026-11-29 — J51: quitar Firebase del front (EVA3, J12) (Johann)

**HU trabajada:** tarea J12 de `docs/plan-eva3.md`. Rama: `chore/eva3-j12-quitar-firebase` (sale de la de J9 y trae `main` con M3 de Martín).

**Qué se hizo:**
- Se borró `src/services/firebase.ts` y la dependencia `firebase` de `package.json` (`npm uninstall firebase`).
- `cargaDatos.ts` vuelve a cargar las reservas junto con lo demás: con M3 (Martín) ya vienen de `/api/reservas/`, así que se quitó el bloque temporal que dejó J8.
- Se borró `src/data/`: eran los datos de prueba que se subían a Firestore la primera vez y ya nadie los importaba. Ahora los carga el back con `loaddata`.
- `CLAUDE.md` y `README.md` ya no dicen que los datos están en Firebase.
- Se dejó `docs/firestore.rules` como registro de lo que se hizo en la EVA2 (no lo usa el código).
- `npm run build`, `npm run lint` y `npm test` (51 tests) sin errores. Ningún archivo de `src/` importa Firebase.

**Archivos tocados:** `src/services/firebase.ts` (borrado), `src/data/` (borrada), `src/services/cargaDatos.ts`, `package.json`, `package-lock.json`, `CLAUDE.md`, `README.md`, `docs/avance/2026-11-29-J51-eva3-quitar-firebase.md`.
