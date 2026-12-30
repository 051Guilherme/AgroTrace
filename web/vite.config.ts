import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const servidor = {
  port: 5173,
  strictPort: true,
  allowedHosts: ['.trycloudflare.com'],
  proxy: {
    '/api': { target: 'http://localhost:3333', rewrite: (caminho: string) => caminho.replace(/^\/api/, '') },
  },
};

export default defineConfig({
  plugins: [react()],
  server: servidor,
  preview: servidor,
});
