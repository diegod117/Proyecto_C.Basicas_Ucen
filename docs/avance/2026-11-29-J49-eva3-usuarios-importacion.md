# 2026-11-29 — J49: usuarios e importación del Excel contra la API de Django (EVA3, J9) (Johann)

**HU trabajada:** tarea J9 de `docs/plan-eva3.md` (HU-15, RF-14, HU-16, RF-15). Rama: `feature/eva3-j9-usuarios-importacion-api` (sale de la de J8: depende de ella).

**Qué se hizo:**
- **Usuarios** (`usuariosService`): lista, agrega, cambia el rol y desactiva con `/api/usuarios/`.
  - El back no manda correos, así que ya no hay "enlace para crear la contraseña". Al agregar un usuario se genera una **contraseña inicial al azar** (`utils/contrasenas.ts`) que el encargado ve **una sola vez** para entregársela.
  - "Reenviar acceso" pasa a ser **"Nueva contraseña"** (`generarContrasenaNueva`), para quien la olvidó.
  - Se borró `cuentasService.ts` (Firebase Authentication) y `documentoAUsuario`.
- **Carga del Excel** (`importacionService`): las filas válidas se mandan **de a 9** a `POST /api/recursos/importar/`, con su n° de fila del Excel. El back guarda cada tanda entera o nada; si una falla, la carga se detiene y el mensaje muestra los errores por fila (`utils/erroresApi.ts`). Al final se vuelve a pedir el inventario.
  - La revisión de la planilla ahora marca con error una descripción de más de 400 caracteres.
  - Se quitaron las funciones temporales de J8 (`obtenerSiguienteIdRecurso`, `crearRegistroAlta`...).
- En el back (PR #19): `Recurso.nombre` acepta 400 caracteres. La planilla real tiene 3 kits con nombres de 225 a 338 caracteres que se rechazaban.
- **Tests:** `utils/contrasenas.test.ts` (2) y `utils/erroresApi.test.ts` (4).
- **Probado contra el back real** (una base aparte):
  - Usuarios: crear uno, entrar con la contraseña generada, correo repetido rechazado, cambiar el rol, generar una nueva, desactivarlo (ya no entra) y no dejar el sistema sin encargado.
  - Planilla real `InventarioIng2026LabB206.xlsx`: 143 filas. Se crean las 13 categorías y las salas que faltan, se guardan **140 recursos en 16 tandas** (621 ms en local) y quedan 3 filas con error en la vista previa. Al cargarla de nuevo, todas se detectan como repetidas.

**Cómo probarlo en el navegador:** con el back corriendo, entrar como encargado → Configuración → Usuarios → agregar uno (anotar la contraseña del mensaje verde) → cerrar sesión y entrar con ese usuario. Para la carga: menú "Cargar planilla" → elegir el `.xlsx` → paso 1 (crear categorías y salas) → paso 2 (guardar).

**Archivos tocados:** `src/services/usuariosService.ts`, `src/services/cuentasService.ts` (borrado), `src/services/firebase.ts`, `src/services/importacionService.ts`, `src/services/recursosService.ts`, `src/services/historialService.ts`, `src/types/Usuario.ts`, `src/types/Importacion.ts`, `src/utils/contrasenas.ts`, `src/utils/contrasenas.test.ts`, `src/utils/erroresApi.ts`, `src/utils/erroresApi.test.ts`, `src/utils/usuarios.ts`, `src/utils/revisionPlanilla.ts`, `src/components/SeccionUsuarios.tsx`, `src/components/TablaUsuarios.tsx`, `src/components/PasoGuardarCarga.tsx`, `src/components/MensajeResultadoCarga.tsx`, `docs/avance/2026-11-29-J49-eva3-usuarios-importacion.md`.
