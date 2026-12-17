import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Development only: the browser calls /api/... on the Vite server and Vite
// forwards it to the API. In the Compose stack, nginx does the same job.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
