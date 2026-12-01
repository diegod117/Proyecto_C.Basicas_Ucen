# J55 — Buscador de recursos en Reservas e Incidencias

- **HU:** HU-03 (crear reserva), HU-04 (registrar incidencia)
- **Rama:** `feature/hu-03-buscador-recurso`

## Qué se pidió
Con los ~150 recursos de la planilla, elegir el recurso en un `<select>` ya no servía.
Debía ser con una barra de búsqueda o con los recursos desplegados en pantalla, en Reservas y en Incidencias.

## Cambio
- `utils/buscadorRecurso.ts` (nuevo): `buscarRecursos(lista, texto, maximo)` busca en nombre, ubicación
  y categoría, sin importar mayúsculas ni tildes (reusa `prepararTextoParaBuscar`), con varias palabras
  en cualquier orden. Devuelve hasta `MAXIMO_RESULTADOS = 20` y el total de coincidencias.
- `components/BuscadorRecurso.tsx` + `.css` (nuevos): campo de búsqueda con la lista de resultados siempre
  visible debajo (con su sala y unidades disponibles, alto máximo con barra propia). Al hacer clic queda el
  recurso elegido con un botón "Cambiar". Si hay más de 20, pide escribir más para acotar.
- `FormularioReserva.tsx`: usa el buscador; el recurso queda en su propia fila (los nombres son largos) y
  docente + fecha pasan a la fila 2.
- `FormularioIncidencia.tsx`: usa el buscador en "Recurso afectado".
- Tests: `buscadorRecurso.test.ts` (5) y `BuscadorRecurso.test.tsx` (4) nuevos; los de los dos formularios
  ahora eligen el recurso escribiendo y haciendo clic.

## Verificación
`npx jest` (61 OK), `npm run build` y `npm run lint` sin errores.
