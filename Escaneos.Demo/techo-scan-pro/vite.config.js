import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import serviceWorker from './pwa/plugin.js';

export default defineConfig({
  // En la web de AquaTech se publica en /medidor/ (BASE_PATH=/medidor/ al compilar). Por defecto, en la raíz.
  base: process.env.BASE_PATH || '/',
  plugins: [react(), serviceWorker()],
  server: {
    port: 3002,
    open: false
  },
  build: {
    outDir: 'dist',
    sourcemap: false
  }
});
