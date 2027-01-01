import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@shared': path.resolve(__dirname, 'shared'),
    },
  },
  server: {
    port: 5178,
    strictPort: false,
    watch: {
      ignored: ['**/projects/**'],
    },
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4791',
        changeOrigin: true,
      },
      '/media': {
        target: 'http://127.0.0.1:4791',
        changeOrigin: true,
      },
    },
  },
});
