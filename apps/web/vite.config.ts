import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { coverage } from '../../vitest.coverage';

// In dev, forward API + WebSocket traffic to `wrangler dev` so cookies stay same-origin.
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // `s.betSpot` works for `.bet-spot { ... }` in a CSS module.
  css: { modules: { localsConvention: 'camelCase' } },
  server: { proxy: { '/api': { target: 'http://127.0.0.1:8787', ws: true } } },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: { modules: { classNameStrategy: 'non-scoped' } },
    include: ['src/**/*.test.{ts,tsx}'],
    // main.tsx only mounts <App/> into the page; the app itself is covered through App.test.tsx.
    coverage: coverage(['src/main.tsx']),
  },
});
