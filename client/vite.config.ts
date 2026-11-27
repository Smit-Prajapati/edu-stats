import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';

/** Where the API runs. Override with API_TARGET to point the dev server at another instance. */
const apiTarget = process.env.API_TARGET ?? 'http://localhost:5050';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5173,
    // Same-origin in development, so the refresh cookie behaves like production.
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
        // API not running: answer 503 (not Vite's bare 500) so the app can say "cannot reach the server".
        configure: (proxy) => {
          proxy.on('error', (_err, _req, res) => {
            if ('writeHead' in res && !res.headersSent) {
              res.writeHead(503, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: { code: 'NETWORK_ERROR', message: 'API unavailable.' } }));
            }
          });
        },
      },
      '/socket.io': { target: apiTarget, ws: true },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
