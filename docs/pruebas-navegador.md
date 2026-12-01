# Pruebas en el navegador (EVA3)

> **Nota:** estas pruebas se hacen **después de que J8 (servicios de inventario contra la API) esté en `main`**.
> Antes, `cargaDatos.ts` sigue leyendo la configuración y los recursos desde Firestore, que ya no tiene sesión (el login es con Django desde J7).
> Por eso, después de iniciar sesión, toda la app muestra "No se pudieron cargar los datos del inventario".

Preparación (igual para todas las secciones):
1. Back: `python manage.py runserver` con los fixtures cargados (`loaddata usuarios inventario reservas incidencias`).
2. Front: `.env` con `VITE_API_URL=http://127.0.0.1:8000/api` y `npm run dev`.
3. Usuarios: `encargado@prueba.cl`, `departamento@prueba.cl` y `docente@prueba.cl`, todos con la clave `prueba123`.

Cada sección la agrega quien hizo la tarea. Al terminar una prueba, se marca con `[x]`.

---

## D3 — Incidencias y alertas contra el back (Diego)

### Incidencias como encargado
- [x] En **Incidencias** se ven las 3 incidencias de prueba con su fecha (`AAAA-MM-DD HH:MM`), el recurso, la unidad (si tiene), quién la registró y su estado.
- [x] El campo **Docente presente** es una lista que solo muestra a los docentes activos (Ana Morales, Carlos Fuentes y Jorge Paredes).
- [x] Registrar sin docente muestra "Debe seleccionar el docente presente." y conserva lo escrito (CA-04.4).
- [x] Marcar "¿Hubo personas afectadas?" sin escribir el detalle muestra un error y no se registra.
- [x] Registrar una incidencia del Multímetro con una unidad y un docente: sale el mensaje "Estado inicial: pendiente" y la incidencia aparece primera en la tabla, como "Pendiente", a nombre del encargado (CA-04.3, HU-10).
- [x] El estado de la unidad en la ficha del recurso **no** cambió (CA-04.3).
- [x] "Pasar a en revisión" y después "Marcar como resuelta" funcionan. Una resuelta ya no tiene botones.
- [x] Al recargar la página (F5) la incidencia sigue ahí, con su estado nuevo.

### Incidencias como departamento
- [x] Ve la tabla, pero no el formulario: aparece "Tu rol solo permite consultar las incidencias…".
- [x] No hay columna "Acción".

### Alertas
- [x] Como encargado, el **contador del menú** muestra la misma cantidad que `GET /api/alertas/` (campo `count`) (CA-05.1).
- [x] En **Alertas** se ven las tarjetas con su tipo, su mensaje y su ubicación (código y sala). Los filtros Reparación, Mantención y Reposición cuentan y filtran bien (CA-05.2).
- [x] Al pasar un recurso a "Dañado" desde su ficha, el contador del menú sube solo, sin recargar, y aparece la alerta de reparación (HU-09).
- [x] Al dejarlo otra vez "Disponible", la alerta desaparece sola (CA-05.3).
- [x] Como departamento: ve el contador y el panel.
- [x] Como docente: no aparecen **Incidencias** ni **Alertas** en el menú, y escribir `/alertas` en la barra lo devuelve al inventario (CA-05.4).

### Celular
- [x] Con un ancho de 360 px (F12, modo dispositivo), el formulario de incidencias y las tarjetas de alerta se ven sin desplazamiento horizontal (RNF-01).
