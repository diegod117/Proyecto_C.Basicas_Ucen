// jest.config.js
// Configuración de Jest, la herramienta que corre los tests del front (EVA3).
// Se ejecuta con "npm test". El build de Vite no usa este archivo.
// Cubre: EVA3, testing (J10)

export default {
  // ts-jest traduce TypeScript (.ts y .tsx) a JavaScript antes de correr cada test.
  // Usa tsconfig.test.json, que agrega los tipos de Jest.
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { tsconfig: 'tsconfig.test.json' }],
  },

  // jsdom es un navegador "de mentira" hecho en JavaScript: tiene document,
  // window y localStorage, así React puede dibujar componentes sin abrir Chrome.
  testEnvironment: 'jsdom',

  // Se ejecuta antes de cada archivo de test (activa toBeInTheDocument, etc.)
  setupFilesAfterEnv: ['<rootDir>/src/tests/configuracionJest.ts'],

  // Reemplazos: cuando el código importa algo que Jest no entiende,
  // le damos otro archivo en su lugar (un "mock").
  moduleNameMapper: {
    // Los .css solo los entiende Vite: en los tests se cambian por un archivo vacío.
    '\\.css$': '<rootDir>/src/tests/mocks/estilos.ts',
    // OJO: services/config.ts NO se reemplaza aquí. Una regla como '/config$'
    // también tapaba archivos de las librerías (Testing Library tiene su propio
    // ./config). Se reemplaza con jest.mock en src/tests/configuracionJest.ts.
  },

  // Dónde buscar los tests: archivos que terminan en .test.ts o .test.tsx
  testMatch: ['<rootDir>/src/**/*.test.ts', '<rootDir>/src/**/*.test.tsx'],
};
