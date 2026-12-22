import { defineConfig } from 'vite';
import { API_PORT } from './server/port.ts';

export default defineConfig({
  server: {
    proxy: { '/api': { target: `http://127.0.0.1:${API_PORT}`, ws: true } },
  },
});
