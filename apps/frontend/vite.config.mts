/// <reference types='vitest/config' />

import { nxReadySignal } from '@nx/vite/plugins/nx-ready-signal.plugin';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { previewServer } from './src/net/preview-server.mts';

// Vite reads the VITE_ settings only after this file has run.
Object.assign(process.env, previewServer(process.env));

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/apps/frontend',
  server: {
    port: 4200,
    // Bind all interfaces so a phone on the same Wi-Fi can reach the dev server (companion
    // pairing, #1). Open the desktop at http://<LAN-IP>:4200 so the QR encodes that origin.
    host: true,
  },
  preview: {
    port: 4300,
    host: 'localhost',
  },
  plugins: [react(), nxReadySignal()],
  build: {
    outDir: '../../dist/apps/frontend',
    emptyOutDir: true,
    reportCompressedSize: true,
    // Link previews never run the app, so these routes need their own pages to carry their own tags.
    rolldownOptions: {
      input: ['index.html', 'daily.html', 'challenge.html'].map((page) => `${import.meta.dirname}/${page}`),
    },
    commonjsOptions: {
      transformMixedEsModules: true,
    },
  },
  test: {
    watch: false,
    globals: true,
    environment: 'jsdom',
    setupFiles: ['src/test/english.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    testTimeout: 30_000,
    hookTimeout: 60_000,
    reporters: ['default'],
    coverage: {
      reportsDirectory: '../../coverage/apps/frontend',
      provider: 'v8',
    },
  },
});
