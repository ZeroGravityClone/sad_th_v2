import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/auth': 'http://127.0.0.1:8787',
      '/users': 'http://127.0.0.1:8787',
      '/workers': 'http://127.0.0.1:8787',
      '/documents': 'http://127.0.0.1:8787',
      '/admin': 'http://127.0.0.1:8787'
    }
  }
});