# 2026-11-28 — J46: login y logout con el token de Django (EVA3, J7) (Johann)

**HU trabajada:** tarea J7 de `docs/plan-eva3.md` (login con token). Cubre la sección 3.4 de requerimientos, RNF-03 y HU-15 (CA-15.3). Rama: `feature/eva3-j7-login-token` (sale de la rama de J6).

**Qué se hizo:**
- `src/services/authService.ts` ya no usa Firebase:
  - `iniciarSesion`: `POST /api/token/` con el correo en minúsculas como `username` → guarda el token → `GET /api/usuarios/yo/` para el rol → avisa a App.
  - Django responde 400 si la contraseña está mala o si la cuenta está desactivada (no entrega token a cuentas inactivas): se muestra un solo mensaje para los dos casos.
  - `escucharSesion`: al abrir la página revisa el token guardado. Si el back lo rechaza (403), lo borra y muestra "Tu sesión terminó". Sin conexión no lo borra.
  - `cerrarSesion`: borra el token del navegador y avisa a App.
  - `convertirUsuario`: adaptador del JSON de `/yo/` al tipo `Usuario`. `ContextoUsuario` y `useUsuario()` no cambian.
- `App.tsx`: `manejarCerrarSesion` ya no es `async`.
- "¿Olvidaste tu contraseña?" muestra un aviso: Django no envía correos, así que la contraseña la cambia el encargado (decisión de Johann).
- **Ojo (decisión de Johann):** las pantallas todavía leen Firestore, que exige una sesión de Firebase. Hasta J8, M3 y D3 el login funciona, pero las pantallas de datos fallan al cargar.
- Se probó con un script de Node contra el back local: contraseña mala, login con mayúsculas, recargar con token, token inválido y logout. CORS deja pasar `Authorization` desde `localhost:5173`.

**Cómo probarlo:** con el back corriendo (`python manage.py runserver`) y `.env` creado, `npm run dev` → entrar con `docente@prueba.cl` / `prueba123` → recargar (sigue conectado) → "Cerrar sesión".

**Archivos tocados:** `src/services/authService.ts`, `src/App.tsx`, `src/components/FormularioIngreso.tsx`, `src/components/FormularioRecuperarContrasena.tsx`, `src/types/Usuario.ts`, `docs/avance/2026-11-28-J46-eva3-login-token.md`.
