# 2026-11-29 — J48: servicios del inventario contra la API de Django (EVA3, J8) (Johann)

**HU trabajada:** tarea J8 de `docs/plan-eva3.md` (HU-01, HU-02, HU-06, HU-11, HU-12, HU-14, RF-08, RF-10, RNF-08). Rama: `feature/eva3-j8-inventario-api`.

**Qué se hizo:**
- **Adaptadores** (el JSON de Django en snake_case y con ids → los tipos de siempre del front, así los componentes casi no cambian):
  - `types/InventarioApi.ts`: moldes del JSON de categorías, torres, salas, recursos, unidades y movimientos.
  - `services/adaptadorConfiguracion.ts`, `adaptadorInventario.ts` y `adaptadorMovimiento.ts`. La clave de una categoría se arma con su nombre (`crearClaveCategoria`), igual que antes.
  - `Categoria`, `Torre`, `Sala` y `Unidad` tienen un `id?` opcional: el de Django, que el back pide para guardar.
- **Servicios:**
  - `configuracionService`: lee y agrega en `/api/categorias/`, `/api/torres/` y `/api/salas/`. Si una sala nueva es de una torre que no existe, crea la torre primero.
  - `recursosService`: carga `/api/recursos/` (todas las páginas). "Agregar recurso" manda una tanda de 1 a `/api/recursos/importar/`, así el recurso y sus n° de serie se guardan juntos o no se guarda nada.
  - `historialService`: carga `/api/movimientos/`. El docente recibe 403 (RNF-08) y su historial queda vacío.
  - `cambioEstadoService` (nuevo), `movimientosService` y `registroMovimientos` (nuevo): cada cambio de estado, entrada o salida es un `POST /api/movimientos/` (uno por unidad en equipos). El cambio de ubicación es un `PATCH` del recurso con su motivo. Después se vuelven a pedir el recurso y su historial: **las cantidades las calcula Django**, el front ya no las calcula.
- **Componentes:** los 5 formularios y "Agregar recurso" ya no mandan el nombre del usuario (Django lo sabe por el token). La ficha oculta el historial al docente (`puedeVerHistorial`).
- `cargaDatos`: las reservas todavía usan Firestore (M3, Martín). Mientras tanto, si su carga falla solo se avisa en la consola y el resto de la app funciona.
- Queda en Firestore (temporal, hasta J9): la importación del Excel y las funciones que usa (`obtenerSiguienteIdRecurso`, `crearRegistroAlta`...).
- En el back se agregaron 2 cambios chicos para esto: `/api/recursos/importar/` devuelve los `ids` creados (PR #17) y el `PATCH` del recurso guarda el motivo del cambio de ubicación (PR #18).
- **Tests:** `services/adaptadorInventario.test.ts` (8 tests de los adaptadores). Además se probaron todos los servicios contra el back real (una base de prueba aparte): carga, agregar un equipo con 2 n° de serie, cambio de estado por cantidad y por unidad, entrada con unidad nueva, salida, cambio de ubicación con motivo, mover más de lo que hay (rechazado) y docente sin historial.

**Cómo probarlo en el navegador:** con el back corriendo (`python manage.py runserver`) y `.env` con `VITE_API_URL=http://127.0.0.1:8000/api`, `npm run dev`, entrar como `encargado@prueba.cl` / `prueba123`, abrir un recurso y cambiar el estado de una unidad: las cantidades y el historial se actualizan con lo que guardó Django.

**Archivos tocados:** `src/types/InventarioApi.ts`, `src/types/Configuracion.ts`, `src/types/Recurso.ts`, `src/services/adaptadorConfiguracion.ts`, `src/services/adaptadorInventario.ts`, `src/services/adaptadorMovimiento.ts`, `src/services/adaptadorInventario.test.ts`, `src/services/configuracionService.ts`, `src/services/recursosService.ts`, `src/services/historialService.ts`, `src/services/cambioEstadoService.ts`, `src/services/movimientosService.ts`, `src/services/registroMovimientos.ts`, `src/services/cargaDatos.ts`, `src/utils/permisos.ts`, `src/components/FichaRecurso.tsx`, `src/components/FormularioNuevoRecurso.tsx`, `src/components/FormularioCambioEstado.tsx`, `src/components/FormularioCambioEstadoUnidades.tsx`, `src/components/FormularioEntrada.tsx`, `src/components/FormularioSalida.tsx`, `src/components/FormularioCambioUbicacion.tsx`, `docs/avance/2026-11-29-J48-eva3-servicios-inventario.md`.
