# 2026-11-28 — J45: base para conectar el front con Django (EVA3, J6) (Johann)

**HU trabajada:** tarea J6 de `docs/plan-eva3.md` (conexión front-back). Rama: `feature/eva3-j6-config-api`.

**Qué se hizo:**
- `src/services/config.ts`: único lugar que lee `VITE_API_URL` (la URL de la API nunca queda escrita en el código). Si falta, avisa en la consola.
- `src/vite-env.d.ts`: le dice a TypeScript que existe `VITE_API_URL` (si no, sería `any`).
- `src/services/api.ts`:
  - `pedirApi(ruta, metodo, cuerpo)` agrega `Authorization: Token <clave>` si hay sesión, manda el cuerpo como JSON y, si algo falla, lanza un `ErrorApi` con el código HTTP (0 = sin conexión) y un mensaje listo para mostrar.
  - `guardarToken`, `leerToken` y `borrarToken` manejan el token en `localStorage`.
  - `pedirTodasLasPaginas(ruta)` sigue el campo `next` hasta juntar todas las páginas de 9. Toma solo la parte después del `?`, porque en Render `next` podría venir con `http` en vez de `https`.
- `src/utils/erroresApi.ts`: arma el mensaje desde `{"detail": ...}` o `{"campo": ["..."]}` de DRF.
- `src/types/Api.ts`: tipos `MetodoHttp` y `PaginaApi`.
- `.env.example` (sí se sube) y `.env` agregado a `.gitignore`.
- Todavía ninguna pantalla usa la API: la app sigue igual con Firebase (eso cambia en J7 y J8).
- Se probó con un script de Node contra el back local: sin token responde 403 con mensaje, contraseña mala da 400, `/usuarios/yo/` trae el rol y `/recursos/` junta las 2 páginas (10 recursos).

**Cómo usarlo:** copiar `.env.example` como `.env` y volver a ejecutar `npm run dev`.

**Archivos tocados:** `src/services/config.ts`, `src/services/api.ts`, `src/utils/erroresApi.ts`, `src/types/Api.ts`, `src/vite-env.d.ts`, `.env.example`, `.gitignore`, `docs/avance/2026-11-28-J45-eva3-config-api.md`.
