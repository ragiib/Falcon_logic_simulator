import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replaceAll('\\', '/');
          if (
            normalized.includes('/node_modules/react/') ||
            normalized.includes('/node_modules/react-dom/') ||
            normalized.includes('/node_modules/scheduler/') ||
            normalized.includes('/node_modules/zustand/')
          ) {
            return 'react';
          }
          if (
            normalized.includes('/node_modules/@xyflow/') ||
            /\/node_modules\/d3-[^/]+\//.test(normalized)
          ) {
            return 'flow';
          }
          if (normalized.includes('/node_modules/zod/')) {
            return 'zod';
          }
          return undefined;
        },
      },
    },
  },
  test: {
    environment: 'node',
  },
});
