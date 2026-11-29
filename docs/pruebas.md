# Pruebas automáticas del front (Jest + React Testing Library)

Tabla de todos los tests del front (EVA3, tarea D6 de `docs/plan-eva3.md`): archivo, qué prueba, qué requisito cubre y el comando para correr **cada test solo**.

**Índice de pruebas del proyecto:**
- Back (Django TestCase): [`inventarioBackend/docs/pruebas.md`](https://github.com/johanncortes/inventarioBackend/blob/main/docs/pruebas.md)
- Front (este archivo): [`Proyecto_C.Basicas_Ucen/docs/pruebas.md`](https://github.com/diegod117/Proyecto_C.Basicas_Ucen/blob/main/docs/pruebas.md)
- Pruebas en el navegador (front): [`docs/pruebas-navegador.md`](pruebas-navegador.md)
- Pruebas de carga con Locust (back): `inventarioBackend/docs/pruebas-carga.md` (pendiente, M6)

## Tests para la demo

Tres tests rápidos y fáciles de explicar. Se corren desde la carpeta del front, sin el back encendido.
Por ahora solo existen los tests de J10; esta lista se actualiza cuando entren D4 y D5.

1. **Componente (React Testing Library):** al hacer clic en "Limpiar filtros", el componente llama a la función que le pasó la página (se revisa con `jest.fn()`, HU-01).
   `npx jest MensajeSinResultados -t "llama a onLimpiarFiltros"`
2. **pedirApi, token:** arma la URL con `VITE_API_URL` (simulada) y manda `Authorization: Token ...`, sin llamar al servidor de verdad (`fetch` simulado).
   `npx jest api.test -t "arma la URL"`
3. **pedirApi, errores:** si Django responde 403, `pedirApi` lanza un `ErrorApi` con el mensaje del back, para mostrarlo en pantalla (RNF-03).
   `npx jest api.test -t "lanza ErrorApi"`

---

## 1. Antes de correr los tests

1. Después de traer J10 a tu rama (`git pull origin main`), ejecuta `npm install` una vez: J10 agregó Jest y Testing Library como dependencias de desarrollo.
2. No hace falta el back, ni `npm run dev`, ni el archivo `.env`. `services/config.ts` se simula con `jest.mock` (ver `src/tests/configuracionJest.ts`) y `fetch` se simula en cada test.
3. Los comandos se escriben en la carpeta del front. Se probaron en Git Bash y en `cmd` (falta probarlos en PowerShell).

## 2. Comandos

| Qué se corre | Comando |
|---|---|
| Todos los tests del front | `npm test` |
| Un archivo de tests | `npx jest MensajeSinResultados` |
| Un solo test de un archivo | `npx jest MensajeSinResultados -t "muestra el texto de CA-01.4"` |

- Lo primero es el nombre (o parte del nombre) del archivo `*.test.ts(x)`.
- `-t` elige el test por su nombre: basta una parte del texto que va en `test('...')`, sin comillas por dentro. Los demás tests del archivo salen como "skipped".
- Al final Jest muestra `Tests: N passed`. El total del proyecto no se escribe aquí: lo entrega `npm test`.
- Se usa `npx jest` y no `npm test -- ...`, porque en PowerShell el `--` a veces no le llega a Jest.

## 3. Tests por persona

Cada integrante edita **solo su sección** (entre sus marcadores). Los tests van al lado del archivo que prueban, con el nombre `Algo.test.ts` o `Algo.test.tsx`.

<!-- ===== Base y conexión (Johann) ===== -->

### 3.1 Johann (J10) — 4 tests

| Archivo | Test | Qué prueba | Cubre | Comando para correrlo solo |
|---|---|---|---|---|
| `src/services/api.test.ts` | arma la URL con VITE_API_URL y manda el token guardado | `pedirApi` junta la URL del mock de config con la ruta y manda `Authorization: Token ...` | Conexión front-back (J6) | `npx jest api.test -t "arma la URL"` |
| `src/services/api.test.ts` | si Django responde un error, lanza ErrorApi con su mensaje | Un 403 de Django lanza `ErrorApi` con el mensaje del back | Conexión front-back (J6), RNF-03 | `npx jest api.test -t "lanza ErrorApi"` |
| `src/components/MensajeSinResultados.test.tsx` | muestra el texto de CA-01.4 | Se ve "No se encontraron recursos con esos filtros" | HU-01, CA-01.4 | `npx jest MensajeSinResultados -t "muestra el texto"` |
| `src/components/MensajeSinResultados.test.tsx` | al hacer clic en "Limpiar filtros" llama a onLimpiarFiltros | El botón avisa a la página para limpiar los filtros | HU-01 | `npx jest MensajeSinResultados -t "llama a onLimpiarFiltros"` |

<!-- ===== Fin Base y conexión (Johann) ===== -->

<!-- ===== Reservas (Martín) ===== -->

### 3.2 Martín (M4)

Pendiente (M4).

| Archivo | Test | Qué prueba | Cubre | Comando para correrlo solo |
|---|---|---|---|---|
| `src/.../Algo.test.ts` | (texto del test) | (qué prueba) | (HU, RF o CA) | `npx jest Algo -t "parte del nombre"` |

<!-- ===== Fin Reservas (Martín) ===== -->

<!-- ===== Incidencias, alertas y utils (Diego) ===== -->

### 3.3 Diego (D4, D5)

Pendiente (D4, D5).

| Archivo | Test | Qué prueba | Cubre | Comando para correrlo solo |
|---|---|---|---|---|
| `src/.../Algo.test.ts` | (texto del test) | (qué prueba) | (HU, RF o CA) | `npx jest Algo -t "parte del nombre"` |

<!-- ===== Fin Incidencias, alertas y utils (Diego) ===== -->

## 4. Cómo agregar un test

1. Crea `Algo.test.ts(x)` al lado del archivo que pruebas. Pon arriba un comentario con qué prueba, qué cubre y el comando para correrlo solo (igual que `api.test.ts`).
2. En el **mismo PR**, agrega una fila por test **dentro de tus marcadores** y borra la fila de plantilla de tu sección.
3. Actualiza el número de tests de tu sección. No hay un total general escrito a mano: así dos personas nunca cambian la misma línea.
4. Corre el comando de la fila tal como quedó escrito, para comprobar que está bien.

## 5. Pruebas en el navegador

Las pruebas a mano en el navegador (por tarea) están en [`docs/pruebas-navegador.md`](pruebas-navegador.md). Se hacen cuando J8 esté en `main`.
