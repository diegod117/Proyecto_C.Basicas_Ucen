// Api.ts
// Tipos para hablar con la API de Django (el back).
// Cubre: EVA3, conexión front-back (J6)

// Métodos HTTP que usa el front. Un tipo unión evita errores de tipeo
// (TypeScript no deja escribir 'GETT' o 'post').
export type MetodoHttp = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

// Forma de un listado paginado de Django REST Framework.
// El back entrega 9 elementos por página; "next" es la dirección de la
// página siguiente, o null si ya es la última.
export interface PaginaApi {
  count: number;
  next: string | null;
  previous: string | null;
  results: unknown[];
}
