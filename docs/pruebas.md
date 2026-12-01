# Pruebas automáticas del front (Jest + React Testing Library)

Tabla de todos los tests del front (EVA3, tarea D6 de `docs/plan-eva3.md`): archivo, qué prueba, qué requisito cubre y el comando para correr **cada test solo**.

**Índice de pruebas del proyecto:**
- Back (Django TestCase): [`inventarioBackend/docs/pruebas.md`](https://github.com/johanncortes/inventarioBackend/blob/main/docs/pruebas.md)
- Front (este archivo): [`Proyecto_C.Basicas_Ucen/docs/pruebas.md`](https://github.com/diegod117/Proyecto_C.Basicas_Ucen/blob/main/docs/pruebas.md)
- Pruebas en el navegador (front): [`docs/pruebas-navegador.md`](pruebas-navegador.md)
- Pruebas de carga con Locust (back): `inventarioBackend/docs/pruebas-carga.md` (pendiente, M6)

## Tests para la demo

Cuatro tests rápidos y fáciles de explicar. Se corren desde la carpeta del front, sin el back encendido.
Son de J10 y de D4.

1. **Componente (React Testing Library):** al hacer clic en "Limpiar filtros", el componente llama a la función que le pasó la página (se revisa con `jest.fn()`, HU-01).
   `npx jest MensajeSinResultados -t "llama a onLimpiarFiltros"`
2. **pedirApi, token:** arma la URL con `VITE_API_URL` (simulada) y manda `Authorization: Token ...`, sin llamar al servidor de verdad (`fetch` simulado).
   `npx jest api.test -t "arma la URL"`
3. **pedirApi, errores:** si Django responde 403, `pedirApi` lanza un `ErrorApi` con el mensaje del back, para mostrarlo en pantalla (RNF-03).
   `npx jest api.test -t "lanza ErrorApi"`
4. **Formulario con una regla de negocio:** si se marca "¿Hubo personas afectadas?" y falta el detalle, el formulario de incidencias avisa, no llama al servicio y conserva lo escrito (servicios simulados con `jest.mock`, HU-04, CA-04.4).
   `npx jest FormularioIncidencia -t "falta el detalle"`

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

### 3.1 Johann (J10 y mejoras de la EVA3) — 28 tests

| Archivo | Test | Qué prueba | Cubre | Comando para correrlo solo |
|---|---|---|---|---|
| `src/services/api.test.ts` | arma la URL con VITE_API_URL y manda el token guardado | `pedirApi` junta la URL del mock de config con la ruta y manda `Authorization: Token ...` | Conexión front-back (J6) | `npx jest api.test -t "arma la URL"` |
| `src/services/api.test.ts` | si Django responde un error, lanza ErrorApi con su mensaje | Un 403 de Django lanza `ErrorApi` con el mensaje del back | Conexión front-back (J6), RNF-03 | `npx jest api.test -t "lanza ErrorApi"` |
| `src/components/MensajeSinResultados.test.tsx` | muestra el texto de CA-01.4 | Se ve "No se encontraron recursos con esos filtros" | HU-01, CA-01.4 | `npx jest MensajeSinResultados -t "muestra el texto"` |
| `src/components/MensajeSinResultados.test.tsx` | al hacer clic en "Limpiar filtros" llama a onLimpiarFiltros | El botón avisa a la página para limpiar los filtros | HU-01 | `npx jest MensajeSinResultados -t "llama a onLimpiarFiltros"` |
| `src/utils/buscadorRecurso.test.ts` | con el texto vacío devuelve todos | Sin texto coinciden los 3 recursos | HU-03, HU-04 | `npx jest buscadorRecurso -t "texto vacío"` |
| `src/utils/buscadorRecurso.test.ts` | no importan las mayúsculas ni las tildes | "TERMOMETRO" encuentra "Termómetro digital" | HU-03, HU-04 | `npx jest buscadorRecurso -t "mayúsculas ni las tildes"` |
| `src/utils/buscadorRecurso.test.ts` | busca también por sala y categoría, con varias palabras en cualquier orden | "b307", "insumo" y "fluke multimetro" encuentran lo que corresponde | HU-03, HU-04 | `npx jest buscadorRecurso -t "sala y categoría"` |
| `src/utils/buscadorRecurso.test.ts` | corta al máximo pero informa el total | Con máximo 2 devuelve 2 recursos y total 3 | HU-03, HU-04 | `npx jest buscadorRecurso -t "corta al máximo"` |
| `src/utils/buscadorRecurso.test.ts` | sin coincidencias devuelve una lista vacía | "osciloscopio" no encuentra nada | HU-03, HU-04 | `npx jest buscadorRecurso -t "devuelve una lista vacía"` |
| `src/components/BuscadorRecurso.test.tsx` | al escribir solo deja los recursos que coinciden | La lista muestra sala y disponibles, y al escribir "termometro" queda solo el termómetro | HU-03, HU-04 | `npx jest BuscadorRecurso -t "al escribir"` |
| `src/components/BuscadorRecurso.test.tsx` | sin coincidencias muestra un aviso | Se ve "Ningún recurso coincide con..." | HU-03, HU-04 | `npx jest BuscadorRecurso -t "muestra un aviso"` |
| `src/components/BuscadorRecurso.test.tsx` | al hacer clic en un resultado avisa su id | Elegir el termómetro llama a `onCambiar("2")` | HU-03, HU-04 | `npx jest BuscadorRecurso -t "avisa su id"` |
| `src/components/BuscadorRecurso.test.tsx` | con un recurso elegido lo muestra, y "Cambiar" lo borra | Se ve el elegido sin la lista; "Cambiar" llama a `onCambiar("")` | HU-03, HU-04 | `npx jest BuscadorRecurso -t "Cambiar"` |
| `src/components/TarjetaAlerta.test.tsx` | es un enlace a la ficha del recurso de la alerta | La tarjeta lleva a `/inventario/7` (presionar una alerta abre su recurso) | HU-05, HU-02 | `npx jest TarjetaAlerta -t "enlace a la ficha"` |
| `src/utils/editarRecurso.test.ts` | llena el formulario con lo que tiene el recurso y deja vacío lo que no tiene | Nombre, marca y stock mínimo vienen del recurso; proveedor y fecha quedan vacíos | HU-02 | `npx jest editarRecurso -t "llena el formulario"` |
| `src/utils/editarRecurso.test.ts` | acepta los datos actuales | Los datos del recurso pasan la validación | HU-02 | `npx jest editarRecurso -t "acepta los datos actuales"` |
| `src/utils/editarRecurso.test.ts` | rechaza el nombre vacío, el stock negativo y la fecha futura | Cada caso da su mensaje de error | HU-02, HU-13, RF-12 | `npx jest editarRecurso -t "nombre vacío"` |
| `src/utils/editarRecurso.test.ts` | un insumo solo puede pasar a categorías sin n° de serie | A un insumo se le ofrecen insumo y reactivo | RF-08, HU-12 | `npx jest editarRecurso -t "un insumo"` |
| `src/utils/editarRecurso.test.ts` | un instrumento solo puede pasar a categorías con n° de serie | A un instrumento solo se le ofrece instrumento | RF-08, HU-12 | `npx jest editarRecurso -t "un instrumento"` |
| `src/utils/editarRecurso.test.ts` | acepta cantidades distintas con motivo | 8 disponibles y 1 dañado con motivo es un ajuste válido | HU-06, RF-01 | `npx jest editarRecurso -t "cantidades distintas"` |
| `src/utils/editarRecurso.test.ts` | rechaza números negativos, decimales o vacíos | "-1", "1.5" y "" dan error | RF-01 | `npx jest editarRecurso -t "negativos"` |
| `src/utils/editarRecurso.test.ts` | rechaza si nada cambió o si falta el motivo | Sin cambios o sin motivo no se puede ajustar | HU-06 | `npx jest editarRecurso -t "nada cambió"` |
| `src/components/FormularioAjusteCantidades.test.tsx` | parte con las cantidades de hoy y muestra el total nuevo al escribir | El campo Disponible parte en 10 y el total pasa a 9 | RF-01 | `npx jest FormularioAjusteCantidades -t "total nuevo"` |
| `src/components/FormularioAjusteCantidades.test.tsx` | sin motivo avisa y no guarda | Muestra el aviso y no llama al servicio | HU-06 | `npx jest FormularioAjusteCantidades -t "sin motivo"` |
| `src/components/FormularioAjusteCantidades.test.tsx` | con datos válidos manda las 5 cantidades y el motivo, y avisa a la página | `ajustarCantidades` recibe el id, las 5 cantidades y el motivo; se ve "Ajuste guardado" | HU-06, RF-01 | `npx jest FormularioAjusteCantidades -t "datos válidos"` |
| `src/components/TarjetaRecurso.test.tsx` | sin onEditar no muestra el botón "Editar" | Los roles que no son encargado no ven el botón | RNF-03 | `npx jest TarjetaRecurso -t "sin onEditar"` |
| `src/components/TarjetaRecurso.test.tsx` | "Editar" avisa el id y no abre la ficha | El botón llama a `onEditar(3)` y no a `onSeleccionar` | HU-02, RNF-03 | `npx jest TarjetaRecurso -t "avisa el id"` |
| `src/components/TarjetaRecurso.test.tsx` | un clic en el resto de la tarjeta abre la ficha | Clic en el nombre llama a `onSeleccionar(3)` | HU-01, HU-02 | `npx jest TarjetaRecurso -t "resto de la tarjeta"` |

<!-- ===== Fin Base y conexión (Johann) ===== -->

<!-- ===== Reservas (Martín) ===== -->

### 3.2 Martín (M4) — 11 tests

| Archivo | Test | Qué prueba | Cubre | Comando para correrlo solo |
|---|---|---|---|---|
| `src/utils/disponibilidad.test.ts` | validarCamposReserva avisa si la hora de fin no es posterior al inicio | Rechaza un horario donde `horaFin <= horaInicio` | HU-03 | `npx jest disponibilidad.test -t "hora de fin"` |
| `src/utils/disponibilidad.test.ts` | validarCamposReserva devuelve vacío cuando todos los datos son válidos | Con todos los campos válidos no hay mensaje de error | HU-03 | `npx jest disponibilidad.test -t "datos son válidos"` |
| `src/utils/disponibilidad.test.ts` | seCruzanHorarios detecta solapamiento el mismo día y descarta días distintos | Detecta choques en la misma fecha y los descarta si no se topan o son otro día | HU-07 | `npx jest disponibilidad.test -t "seCruzanHorarios"` |
| `src/utils/estadoReserva.test.ts` | obtenerEstadoReserva distingue programada, en_curso y realizada | Con reloj fijo distingue los 3 estados según la hora actual | RF-03, HU-07 | `npx jest estadoReserva.test -t "distingue"` |
| `src/utils/estadoReserva.test.ts` | textoEstadoReserva devuelve el texto legible de cada estado | Devuelve "Programada", "En curso" y "Realizada" | RF-03 | `npx jest estadoReserva.test -t "texto legible"` |
| `src/services/adaptadorReserva.test.ts` | convierte el JSON de Django al tipo Reserva y recorta las horas a HH:MM | `convertirReserva` pasa snake_case a `Reserva` y recorta `HH:MM:SS` a `HH:MM` | HU-03, RF-03 | `npx jest adaptadorReserva -t "recorta las horas"` |
| `src/services/reservasService.test.ts` | cargarReservas junta todas las páginas y omite reservas canceladas | Sigue `next` entre páginas y descarta reservas con `cancelada: true` | RF-03, EVA3 (M3) | `npx jest reservasService -t "todas las páginas"` |
| `src/services/reservasService.test.ts` | consultarDisponibilidad consulta /api/disponibilidad/ y devuelve las unidades libres | Pide `/api/disponibilidad/` con recurso, fecha y horario | HU-07, EVA3 (M3) | `npx jest reservasService -t "consultarDisponibilidad"` |
| `src/services/reservasService.test.ts` | agregarReserva envía POST en snake_case y cancelarReserva envía PATCH | Prueba `POST /api/reservas/` y `PATCH /api/reservas/{id}/` con `fetch` simulado | HU-03, RF-03 | `npx jest reservasService -t "agregarReserva"` |
| `src/components/FormularioReserva.test.tsx` | muestra error si se envía sin elegir recurso y no llama a fetch | Al enviar vacío muestra el aviso y no dispara peticiones | HU-03 | `npx jest FormularioReserva -t "sin elegir recurso"` |
| `src/components/FormularioReserva.test.tsx` | envía una reserva válida por fetch y avisa a la página | Calcula disponibilidad, envía `POST /api/reservas/` y llama a `onReservaCreada` | HU-03, HU-07, HU-08 | `npx jest FormularioReserva -t "reserva válida"` |

<!-- ===== Fin Reservas (Martín) ===== -->

<!-- ===== Incidencias, alertas y utils (Diego) ===== -->

### 3.3 Diego (D4, D5)

D4 (incidencias y alertas) — 10 tests. D5 (utils comunes) — 12 tests, en la segunda tabla.

| Archivo | Test | Qué prueba | Cubre | Comando para correrlo solo |
|---|---|---|---|---|
| `src/utils/alertas.test.ts` | devuelve el texto de cada tipo de alerta | `textoTipoAlerta` da "Mantención", "Reparación" y "Reposición" | HU-05, RF-04 | `npx jest utils/alertas.test -t "cada tipo"` |
| `src/services/alertasService.test.ts` | convertirAlerta arma el id y copia mensaje, ubicación y sala | El adaptador arma el id `alerta-7-reposicion` y copia los datos que manda Django | HU-05, CA-05.2, CA-09.4 | `npx jest alertasService -t "convertirAlerta"` |
| `src/services/alertasService.test.ts` | cargarAlertas junta todas las páginas y reemplaza la lista | Con `fetch` simulado pide la página 2 y junta 3 alertas; al cargar otra vez siguen siendo 3 | HU-05, CA-05.1 | `npx jest alertasService -t "todas las páginas"` |
| `src/services/alertasService.test.ts` | con 403 (docente) no es error y deja la lista vacía | Después de cargar una alerta, un 403 devuelve `''` y deja la lista vacía | CA-05.4, RNF-03 | `npx jest alertasService -t "403"` |
| `src/services/adaptadorIncidencia.test.ts` | convierte el JSON de Django al tipo Incidencia | `convertirIncidencia` cambia los nombres snake_case a los del front y la fecha a `AAAA-MM-DD HH:MM` | HU-04, HU-10, RF-05 | `npx jest adaptadorIncidencia -t "al tipo Incidencia"` |
| `src/services/adaptadorIncidencia.test.ts` | los datos vacíos de Django quedan como undefined o texto vacío | Sin unidad, sin docente y sin detalle quedan `undefined` o `''` | HU-04, CA-12.4 | `npx jest adaptadorIncidencia -t "datos vacíos"` |
| `src/components/TarjetaAlerta.test.tsx` | muestra el tipo, el mensaje, la fecha y la ubicación | La tarjeta muestra lo que manda Django y tiene la clase de color de su tipo | HU-05, CA-05.2 | `npx jest TarjetaAlerta -t "muestra el tipo"` |
| `src/components/FormularioIncidencia.test.tsx` | si hay afectados y falta el detalle, avisa y no registra | Muestra el error, no llama al servicio y conserva la descripción | HU-04, CA-04.4 | `npx jest FormularioIncidencia -t "falta el detalle"` |
| `src/components/FormularioIncidencia.test.tsx` | con los datos completos llama al servicio y avisa a la página | `agregarIncidencia` recibe el recurso, el id del docente y la descripción, y se avisa a la página | HU-04, RF-05, HU-10 | `npx jest FormularioIncidencia -t "datos completos"` |
| `src/components/FormularioIncidencia.test.tsx` | si Django rechaza los datos, muestra su mensaje | El mensaje del error del back aparece en el formulario | HU-04, CA-04.4 | `npx jest FormularioIncidencia -t "Django rechaza"` |

D5 (utils comunes). Los tests que dependen de la fecha de hoy congelan el reloj de Jest (`jest.useFakeTimers` y `jest.setSystemTime`).

| Archivo | Test | Qué prueba | Cubre | Comando para correrlo solo |
|---|---|---|---|---|
| `src/utils/paginacion.test.ts` | redondea hacia arriba el total de páginas | 10 recursos de 9 en 9 son 2 páginas; 9 son 1 y 18 son 2 | HU-01, CA-01.3 | `npx jest paginacion -t "redondea"` |
| `src/utils/paginacion.test.ts` | con la lista vacía hay 1 página y no trae recursos | Sin recursos hay 1 página y la página 1 viene vacía | HU-01, CA-01.4 | `npx jest paginacion -t "lista vacía"` |
| `src/utils/paginacion.test.ts` | la primera página trae 9 y la última solo lo que sobra | Con 10 recursos, la página 1 trae los ids 1 a 9 y la página 2 solo el 10 | HU-01, CA-01.3 | `npx jest paginacion -t "la última solo"` |
| `src/utils/paginacion.test.ts` | una página fuera de rango no trae recursos | La página 3 de 10 recursos viene vacía | HU-01 | `npx jest paginacion -t "fuera de rango"` |
| `src/utils/filtrosInventario.test.ts` | prepararTextoParaBuscar quita mayúsculas, tildes y espacios | `"  Termómetro DIGITAL "` queda `"termometro digital"` | HU-01, RF-02 | `npx jest filtrosInventario -t "quita mayúsculas"` |
| `src/utils/filtrosInventario.test.ts` | busca por nombre sin importar tildes ni mayúsculas | `"MULTIMETRO"` encuentra "Multímetro Fluke 87V"; un texto que no existe no encuentra nada | HU-01, RF-02 | `npx jest filtrosInventario -t "sin importar tildes"` |
| `src/utils/filtrosInventario.test.ts` | sin filtros devuelve todo y los filtros se combinan | Sin filtros salen los 3; categoría + estado dañado deja solo el multímetro; con el laboratorio B308 no queda ninguno | HU-01, RF-02 | `npx jest filtrosInventario -t "se combinan"` |
| `src/utils/filtrosInventario.test.ts` | hayFiltrosActivos solo es true si hay un filtro elegido | Un buscador con puros espacios no cuenta; una categoría elegida sí | HU-01 | `npx jest filtrosInventario -t "hayFiltrosActivos"` |
| `src/utils/filtrosInventario.test.ts` | filtra por antigüedad con el reloj fijo | Con hoy = 31-10-2026: "Menos de 1 año" da el multímetro, "Más de 2 años" el termómetro, y el recurso sin fecha no sale | HU-13, RF-12, CA-13.3 | `npx jest filtrosInventario -t "antigüedad"` |
| `src/utils/fechas.test.ts` | obtenerFechaActual arma AAAA-MM-DD HH:MM con ceros | Con el reloj en el 5 de marzo de 2026 a las 08:07 da `"2026-03-05 08:07"` | HU-10 | `npx jest fechas -t "con ceros"` |
| `src/utils/fechas.test.ts` | obtenerFechaHoy devuelve solo la fecha | Con el mismo reloj da `"2026-03-05"` | HU-03, CA-03.3 | `npx jest fechas -t "solo la fecha"` |
| `src/utils/fechas.test.ts` | formatearFechaApi deja AAAA-MM-DD HH:MM | La fecha de Django con zona horaria y con fracciones de segundo queda `"2026-10-01 11:25"` | HU-10 | `npx jest fechas -t "formatearFechaApi"` |

<!-- ===== Fin Incidencias, alertas y utils (Diego) ===== -->

## 4. Cómo agregar un test

1. Crea `Algo.test.ts(x)` al lado del archivo que pruebas. Pon arriba un comentario con qué prueba, qué cubre y el comando para correrlo solo (igual que `api.test.ts`).
2. En el **mismo PR**, agrega una fila por test **dentro de tus marcadores** y borra la fila de plantilla de tu sección.
3. Actualiza el número de tests de tu sección. No hay un total general escrito a mano: así dos personas nunca cambian la misma línea.
4. Corre el comando de la fila tal como quedó escrito, para comprobar que está bien.

## 5. Pruebas en el navegador

Las pruebas a mano en el navegador (por tarea) están en [`docs/pruebas-navegador.md`](pruebas-navegador.md). Se hacen cuando J8 esté en `main`.
