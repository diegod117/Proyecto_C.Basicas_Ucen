// config.ts
// Dirección de la API de Django (el back). Es el ÚNICO archivo que lee
// la variable de entorno VITE_API_URL: así la URL nunca queda escrita en
// el código y cambia sola entre local y producción (Vercel).
//   - Local: archivo .env con VITE_API_URL=http://127.0.0.1:8000/api
//   - Vercel: la misma variable, configurada en el panel del proyecto.
// Cubre: EVA3, conexión front-back (J6)

// import.meta.env es un objeto que arma Vite con las variables del .env.
// Vite reemplaza este valor al hacer "npm run build", por eso en Vercel la
// variable tiene que estar configurada ANTES de desplegar.
let urlLeida = import.meta.env.VITE_API_URL;

if (urlLeida === undefined || urlLeida === '') {
  // No detenemos la app: se avisa en la consola para que sea fácil de encontrar.
  console.error(
    'Falta VITE_API_URL. Copia .env.example como .env y vuelve a ejecutar npm run dev.',
  );
  urlLeida = '';
}

// Le sacamos el "/" final si lo trae (ej: ".../api/"), porque las rutas
// ya empiezan con "/" (ej: "/recursos/"). Así nunca queda "api//recursos/".
if (urlLeida.endsWith('/')) {
  urlLeida = urlLeida.slice(0, -1);
}

export const URL_API: string = urlLeida;
