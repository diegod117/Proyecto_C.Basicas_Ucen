// configuracionJest.ts
// Jest lo ejecuta antes de cada archivo de test (ver setupFilesAfterEnv en jest.config.js).
// Cubre: EVA3, testing (J10)

// jest-dom agrega comprobaciones pensadas para páginas web, como
// expect(boton).toBeInTheDocument() o expect(texto).toHaveTextContent('...').
import '@testing-library/jest-dom';

// Mock de services/config.ts.
// El config real lee import.meta.env, que solo existe cuando corre Vite: Jest
// no lo entiende y el test fallaría antes de empezar. jest.mock reemplaza ESE
// archivo (por su ruta) por el objeto que devuelve la función, para todos los
// archivos que lo importen. La URL es inventada: los tests nunca llaman al
// servidor de verdad, porque fetch se simula en cada test.
jest.mock('../services/config', () => ({
  URL_API: 'http://api-de-prueba/api',
}));

// TextEncoder y TextDecoder existen en los navegadores y en Node, pero jsdom
// no los trae. React Router 7 los usa al cargarse, así que sin esto cualquier
// test que importe react-router-dom (ej. un componente con <Link>) falla antes
// de empezar. Los tomamos del módulo 'util' de Node y los dejamos globales.
import { TextEncoder, TextDecoder } from 'util';
Object.assign(globalThis, { TextEncoder, TextDecoder });
