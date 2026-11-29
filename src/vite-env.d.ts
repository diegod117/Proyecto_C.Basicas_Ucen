// vite-env.d.ts
// Le explica a TypeScript qué variables de entorno (.env) existen.
// Vite deja las variables que empiezan con "VITE_" en import.meta.env, pero
// TypeScript no sabe cuáles son: sin esto, VITE_API_URL tendría tipo "any".
// Cubre: EVA3, conexión front-back (J6)

/// <reference types="vite/client" />

// "interface" con el mismo nombre que la de Vite: TypeScript junta las dos.
// El "?" dice que puede faltar (si alguien no creó su archivo .env).
interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
}
