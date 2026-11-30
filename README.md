# SGIL — Sistema de Inventario C. Básicas

Sistema web de gestión de inventario para los laboratorios del Departamento de Ciencias Básicas (Universidad Central).
Asignatura: Programación de Aplicaciones — Prof. Luis Rojas Rubio.

**Equipo:** Johann Cortés, Martín Zepeda Puelles, Diego Cortés.

## Tecnologías

- React + TypeScript
- Vite (herramienta para correr y compilar el proyecto)
- CSS simple
- Los datos vienen del back de Django + Django REST Framework (repo `inventarioBackend`), con `fetch`
- Jest + React Testing Library para los tests

## Cómo correr el proyecto

Necesitas tener instalado [Node.js](https://nodejs.org/).

```bash
npm install      # instala las dependencias (solo la primera vez)
npm run dev      # inicia el proyecto en modo desarrollo
```

Luego abre en el navegador la dirección que aparece en la terminal (normalmente `http://localhost:5173`).

Otros comandos:

```bash
npm run build    # revisa los tipos y genera la versión final en dist/
npm run lint     # revisa errores comunes en el código
```

## Conexión con el back (EVA3)

El front pide los datos a la API de Django ([inventarioBackend](https://github.com/johanncortes/inventarioBackend)).
La dirección se lee **solo** de la variable `VITE_API_URL` (`src/services/config.ts`), nunca se escribe en el código.

1. Levanta el back (ver su README): `python manage.py runserver`.
2. Copia `.env.example` como `.env` (ese no se sube a Git). Trae `VITE_API_URL=http://127.0.0.1:8000/api`.
3. `npm run dev` y entra con `encargado@prueba.cl` / `prueba123`.

```bash
npm test         # tests de Jest + React Testing Library
```

## Despliegue en Vercel (EVA3)

El back va en Render (sección 8 de su README) y el front en **Vercel**.

1. En [vercel.com](https://vercel.com): **Add New → Project** → importar este repo de GitHub. Vercel detecta Vite solo:
   - Build Command: `npm run build`
   - Output Directory: `dist`
2. En **Settings → Environment Variables** agrega `VITE_API_URL` con la URL del back en Render, terminada en `/api` (ej: `https://sgil-api.onrender.com/api`).
   ⚠️ Vite escribe esta variable **al compilar**: si la cambias, vuelve a desplegar (**Deployments → Redeploy**).
3. En Render, pon la URL que te dio Vercel (ej: `https://sgil.vercel.app`, sin `/` al final) en la variable `CORS_ALLOWED_ORIGINS` del back. Si no, el navegador bloquea las peticiones (error de CORS en la consola).

**¿Para qué es `vercel.json`?** React Router cambia la URL sin pedirle páginas al servidor (`/inventario`, `/reservas`...).
Si alguien recarga en `/inventario`, Vercel buscaría un archivo `inventario` que no existe y respondería 404.
La regla `rewrites` le dice que responda **siempre** con `index.html`; React Router lee la URL y muestra la página correcta.

## Documentación

- `docs/requerimientos.md`: requerimientos funcionales, no funcionales e historias de usuario.
- `docs/avance/`: bitácora de lo que se hizo, un archivo por tarea. Cómo agregar una entrada: `docs/avance.md`.
- `docs/plan-implementacion.md`: qué hace cada integrante, en qué orden y con qué commits.
- `docs/mockup-sgil.html`: diseño de referencia (ábrelo directo en el navegador).
- `CLAUDE.md`: reglas del proyecto.

## Estructura de carpetas

```
src/
├── main.tsx       # punto de entrada
├── App.tsx        # componente principal
├── types/         # interfaces y tipos (Recurso, Reserva, Incidencia)
├── components/    # componentes reutilizables
├── pages/         # pantallas completas
├── services/      # funciones que leen/guardan datos
├── utils/         # funciones de ayuda
└── styles/        # estilos globales
```
