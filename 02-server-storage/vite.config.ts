import { defineConfig } from 'vite';
import { API_PORT } from './server/port.ts';

export default defineConfig({
  server: {
    // ブラウザからは同じオリジンに見えるので、CORS の設定が要らない
    proxy: { '/api': `http://127.0.0.1:${API_PORT}` },
  },
});
