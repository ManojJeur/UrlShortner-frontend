import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:10000',
      '/swagger-ui': 'http://localhost:10000',
      '/v3/api-docs': 'http://localhost:10000',
    },
  },
  test: { environment: 'jsdom', setupFiles: './src/test-setup.ts', globals: true },
});
