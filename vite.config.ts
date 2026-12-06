// maia-ui gallery dev server. Pattern from merope vite.config.ts @ snapshot/flow-engine (df1621e).
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root: 'gallery',
  plugins: [react()],
  clearScreen: false,
  server: { host: '127.0.0.1', port: 5351, strictPort: true, allowedHosts: (process.env.DEV_ALLOWED_HOSTS ?? '').split(',').map(h => h.trim()).filter(Boolean) /* optional, e.g. a Tailscale Serve name (tailnet only); none by default */ },
  build: { outDir: '../dist', emptyOutDir: true },
});
