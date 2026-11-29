# 2026-11-28 — J48: usuarios e importación del Excel contra Django (EVA3, J9) (Johann)

**HU trabajada:** tarea J9 de `docs/plan-eva3.md` (servicio de usuarios + importación del Excel contra `/api/recursos/importar/`). Mantiene HU-15 (RF-14; CA-15.1 a CA-15.4, con el cambio de CA-15.2 explicado abajo) y HU-16 (RF-15; CA-16.1 a CA-16.4), ahora contra el back. Rama: `feature/eva3-j9-usuarios-importacion`.

**Qué se hizo:**
- **Usuarios** (`usuariosService.ts`): la lista sale de `GET /api/usuarios/` (todas las páginas). Se agrega con `POST /api/usuarios/` y se cambia el rol o se desactiva con `PATCH /api/usuarios/{id}/`. `Usuario` tiene ahora `id?`, porque el PATCH lo necesita. El adaptador `convertirUsuarioApi` omite (con un aviso en la consola) a un usuario sin rol, por ejemplo un superusuario sin Perfil.
- **Contraseña al azar (decisión B de Johann):** Django no envía correos. Al crear un usuario, el front genera una contraseña con `crearContrasenaAlAzar()` (`utils/contrasenas.ts`) y la muestra **una sola vez** en `AvisoContrasenaGenerada`, para que el encargado se la entregue a la persona.
  - Cómo es: 12 caracteres sacados con `crypto.getRandomValues` (no `Math.random`, que se puede predecir), sin caracteres que se confundan (0/O, 1/l/I) y siempre con una letra. Cumple los validadores de Django: largo mínimo, no común, no solo números.
  - El aviso desaparece al cerrarlo ("Ya la anoté"), al generar otra contraseña o al salir de la página. La contraseña no se guarda en ninguna parte.
- **"Reenviar acceso" pasa a ser "Generar contraseña nueva":** hace `PATCH {contrasena}` con otra contraseña al azar y la muestra una vez. Antes pide confirmar con "La actual deja de funcionar para iniciar sesión". En la fila propia también se puede usar: así el encargado cambia **su propia** contraseña (su sesión sigue abierta).
- Se borró `cuentasService.ts` (Firebase Authentication). `firebase.ts` sigue hasta J12.
- **Importación** (`importacionService.ts`): las filas válidas se envían de a `RECURSOS_POR_TANDA = 9` a `POST /api/recursos/importar/`.
  - Cada fila lleva el mismo JSON de `POST /api/recursos/` (`armarCuerpoRecurso`) más `fila`, el número de fila del Excel.
  - El back guarda cada tanda completa o nada. Al terminar se vuelven a pedir los recursos (`cargarRecursos`), porque la respuesta no trae ids.
  - `PasoGuardarCarga` y `MensajeResultadoCarga` ya no muestran ids.
- `erroresApi.ts`: el mensaje de un 400 de importar trae el `detail` una vez y después "Fila N: campo: error" por cada fila. Si `fila` viene `null`, se omite "Fila N:". Cada campo puede venir como lista o como texto.
- **Excepción a J8 (decisión de Johann):** usuarios y la carga del Excel muestran el mensaje del back (`ErrorApi.message`). Los demás formularios siguen con el mensaje genérico de J8, incluido el paso 1 de la carga (crear categorías y salas).
- Se quitó el código de Firestore que J8 dejó para J9: el bloque de Excel de `historialService.ts` (`crearRegistroAlta`, `asignarIdsSeguidos`, `agregarRegistroAlLote`, `agregarRegistroEnMemoria`) y `obtenerSiguienteIdRecurso` / `agregarRecursoEnMemoria` de `recursosService.ts`. Ninguno de los dos importa Firebase.

**Desviación de la línea base (no se editó):** CA-15.2 y RF-14 piden enviar un enlace por correo para crear la contraseña. Ahora el front genera la contraseña y el encargado la entrega en persona (decisión B de Johann).

**Limitaciones:**
- **Torre faltante (D2):** si la planilla usa una torre que no existe, la fila sale con error. Esto difiere de la sección 4 de `plan-eva3.md` ("crear categorías, torres y salas"): `revisionPlanilla.ts` no se reescribe. Las torres se crean en Configuración y la vista previa se recalcula sola.
- **Sin "alta" en el historial (D3):** importar no crea el movimiento de alta. El historial de los recursos importados **empieza vacío**, y lo dicen el paso 2 y el mensaje final. **Pendiente del back:** que `importar` (y `POST /api/recursos/`, ya anotado en J47) registre el alta.
- **Una tanda que falla (D4):** la carga se detiene ahí. El mensaje dice cuántos ya quedaron guardados y que, al volver a subir la planilla, esos aparecen como "Ya está cargado". Una fila rechazada por el back (por ejemplo, una marca de más de 60 caracteres, que el front no revisa) hace perder también las otras 8 filas de su tanda. Es una desviación leve de CA-16.3.
- **Contraseña nueva y sesión abierta:** el token de Django no cambia con la contraseña. Quien ya tenía la sesión abierta sigue conectado hasta que cierre sesión. **Desactivar sí corta el acceso de inmediato.**
- **Respuesta perdida:** si el PATCH se guardó pero la respuesta se perdió (se cortó internet), el encargado no ve la contraseña nueva. La solución es volver a generarla, y el mensaje de error lo dice.
- **Mensajes con nombre de campo (D6):** los errores del back llegan como "contrasena: …" o "correo: Ya existe…". Se dejan así.
- **Usuarios de prueba (D5):** en la base local `sgil_db` quedaron desactivados `prueba.j9.433815.docente@prueba.cl` y `prueba.j9.433815.encargado@prueba.cl` (el back no permite borrar usuarios).

**Recordatorio para producción (J11):** cambiar la contraseña de `encargado@prueba.cl` en Render. Primero se crea un encargado real y se prueba que entra; después, en la fila de `encargado@prueba.cl`, "Generar contraseña nueva" (o desactivarlo). Así nunca queda el sistema sin un encargado con contraseña conocida.

**Cómo se probó:**
- `npm run build` y `npm run lint` sin errores en cada commit.
- Script de Node (fuera del repo) que carga los servicios reales con Vite contra el back local (PostgreSQL `sgil_db`). Se detiene si `VITE_API_URL` no es local y no modifica a `encargado@`, `docente@` ni `departamento@prueba.cl`. Resultado: 53 revisiones OK.
  - **Contraseñas:** 2000 generadas, todas válidas.
  - **Usuarios:**
    - agregar docente con contraseña generada y entrar con ella;
    - correo repetido: lo rechazan el front y el back;
    - contraseña corta: la rechaza Django;
    - el rol cambia al instante en `/yo/`;
    - contraseña nueva: la vieja da 400 y el token abierto sigue;
    - desactivar: sin token nuevo y el token abierto se corta;
    - un encargado de prueba genera su propia contraseña sin perder la sesión;
    - el docente recibe 403.
  - **Importación** (3 filas inventadas y una categoría y una sala de prueba):
    - 201 con 3 guardados, "disponibles" y con código `B9xx-SALA`;
    - historial vacío;
    - al volver a subir, salen como "Ya está cargado";
    - una tanda con una fila buena y una con marca de 61 caracteres da 400 con "Fila 9: marca: …" y no guarda ninguna;
    - el docente recibe 403.
  - **Limpieza:** se borraron los recursos, la sala y la categoría de prueba, y los usuarios de fixtures quedaron intactos.
- El `.xlsx` real no se usó.

**Cómo probarlo en el navegador:** con el back corriendo (`python manage.py runserver`), `.env` creado y `npm run dev`:
1. Entrar con `encargado@prueba.cl` / `prueba123` → Configuración → Usuarios → agregar un docente. Aparece su contraseña generada: anotarla y "Ya la anoté".
2. En otra ventana privada, entrar como ese docente con esa contraseña.
3. Como encargado, cambiarle el rol a Departamento; al recargar, el otro ve el menú del departamento.
4. Desactivarlo: ya no puede iniciar sesión. Activarlo y apretar "Generar contraseña nueva": entra con la nueva y la anterior ya no sirve.
5. "Cargar planilla" → subir un `.xlsx` con 3 filas inventadas (con el formato de la planilla, salas con "x") → paso 1 (crear categoría y sala) → paso 2. Se ve "3 recursos cargados, 0 con errores" y el aviso del historial vacío. En Inventario aparecen "disponibles". Volver a subirla: salen "Ya está cargado".
6. Error de fila: subir una planilla con una marca de 61 caracteres. Se ve "La carga se detuvo…" con "Fila N: marca: Asegúrese de que este campo no tenga más de 60 caracteres." y no se guarda esa tanda.
7. Entrar como `docente@prueba.cl`: no ve "Usuarios" ni "Cargar planilla" (si se fuerza, el back responde 403).

**Archivos tocados:** `src/types/Usuario.ts`, `src/types/Importacion.ts`, `src/utils/contrasenas.ts` (nuevo), `src/utils/usuarios.ts`, `src/utils/erroresApi.ts`, `src/services/usuariosService.ts`, `src/services/cuentasService.ts` (borrado), `src/services/importacionService.ts`, `src/services/historialService.ts`, `src/services/recursosService.ts`, `src/components/AvisoContrasenaGenerada.tsx` (nuevo), `src/components/FormularioNuevoUsuario.tsx`, `src/components/TablaUsuarios.tsx`, `src/components/SeccionUsuarios.tsx`, `src/components/SeccionUsuarios.css`, `src/components/PasoGuardarCarga.tsx`, `src/components/MensajeResultadoCarga.tsx`, `docs/avance/2026-11-28-J48-eva3-usuarios-importacion.md`.
