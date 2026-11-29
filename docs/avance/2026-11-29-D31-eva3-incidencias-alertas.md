# 2026-11-29 — D31: incidencias y alertas contra el back (EVA3, D3) (Diego)

**HU trabajada:** tarea D3 de `docs/plan-eva3.md` (HU-04, HU-05, HU-09, HU-10, RF-04, RF-05). Rama: `feature/eva3-d3-incidencias-alertas`.

**Qué se hizo:**
- `src/services/incidenciasService.ts` ya no usa Firestore: usa `pedirApi` y `pedirTodasLasPaginas` contra `/api/incidencias/`.
  - `cargarIncidencias` reemplaza la lista entera en memoria. El docente recibe 403 y la lista queda vacía.
  - `agregarIncidencia` manda el id del recurso, de la unidad y del docente. La fecha, el estado "pendiente" y quién la registra los pone Django (HU-10).
  - El id de la unidad se busca con `GET /api/recursos/{id}/`, porque el front guarda solo su número de serie.
  - `cambiarEstadoIncidencia` hace un PATCH solo con `{estado}`. Si el back responde 400 o 403, devuelve `false`.
  - `cargarDocentes` pide los docentes activos a `/api/usuarios/?perfil__rol=docente&is_active=true`.
- `src/services/adaptadorIncidencia.ts` (nuevo): `convertirIncidencia` pasa el JSON snake_case al tipo `Incidencia`. Va aparte para que el servicio no pase de 150 líneas y para probarlo solo en D4.
- `src/components/CampoDocentePresente.tsx` (nuevo): el docente presente ahora se elige de una lista, porque Django lo guarda por su id. `FormularioIncidencia` lo usa y muestra el mensaje del back si rechaza los datos.
- `TablaIncidencias` muestra `recursoNombre`, que viene en la incidencia, y ya no busca el recurso. Si falla un cambio de estado, el aviso dice "No se pudo guardar el nuevo estado.".
- `src/services/alertasService.ts` (nuevo): `cargarAlertas` pide todas las páginas de `/api/alertas/` (Django las calcula) y `convertirAlerta` las adapta. Con 403 (docente) la lista queda vacía.
- `PaginaAlertas` vuelve a pedir las alertas al abrirse. `TarjetaAlerta` muestra la ubicación que manda el back.
- `App.tsx`: el contador del menú usa `obtenerAlertas()`, y `registrarCambioInventario` vuelve a pedir las alertas (con `try/catch`). El docente no las pide.
- Se borró `generarAlertas()` de `utils/alertas.ts` (queda `textoTipoAlerta`) y `src/data/incidencias.ts`: ya nadie las usaba, y los datos de prueba están en los fixtures del back.
- `cargaDatos.ts` no se tocó.
- Se probó con un script de Node que carga los servicios reales con Vite (`ssrLoadModule`) contra el back local con PostgreSQL (`runserver` en el puerto 8001). Resultado: **28 revisiones OK**, con encargado, departamento y docente.
  - Las incidencias de prueba `[prueba D3]` se borraron al terminar. En la base quedan las 3 del fixture.
- Las pruebas en el navegador quedan en `docs/pruebas-navegador.md` (sección D3), para hacerlas cuando J8 esté en `main`.

**Pendientes y hallazgos:**
1. Hasta que J8 esté en `main`, la app muestra "No se pudieron cargar los datos del inventario" después del login: `cargaDatos.ts` todavía lee la configuración y los recursos desde Firestore.
2. **CA-05.2 ("fecha y origen"):** el back no manda la fecha de la alerta. El front muestra como fecha el momento de la consulta (igual que antes) y como origen la ubicación que manda el back.
3. RNF-06 (hallazgo de D29): el back deja editar cualquier campo con PATCH. El front solo manda el estado.
4. `FormularioIncidencia.tsx` (221 líneas, antes 229) y `App.tsx` (227 líneas) ya pasaban de 150 antes de D3. No se dividieron, para no refactorizar fuera de la tarea.

**Archivos tocados:** `src/types/Incidencia.ts`, `src/types/Alerta.ts`, `src/utils/fechas.ts`, `src/utils/alertas.ts`, `src/services/incidenciasService.ts`, `src/services/adaptadorIncidencia.ts`, `src/services/alertasService.ts`, `src/components/CampoDocentePresente.tsx`, `src/components/FormularioIncidencia.tsx`, `src/components/TablaIncidencias.tsx`, `src/components/TarjetaAlerta.tsx`, `src/pages/PaginaAlertas.tsx`, `src/App.tsx`, `src/data/incidencias.ts` (borrado), `docs/pruebas-navegador.md`, `docs/avance/2026-11-29-D31-eva3-incidencias-alertas.md`.
