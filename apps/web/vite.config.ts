import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In dev, forward API + WebSocket traffic to `wrangler dev` so cookies stay same-origin.
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': { target: 'http://127.0.0.1:8787', ws: true } } },
});
