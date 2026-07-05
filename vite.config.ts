/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      devOptions: { enabled: false },
      workbox: { globIgnores: ['**/admin-*'] },
      manifest: {
        name: 'BakedManila',
        short_name: 'BakedManila',
        start_url: '/',
        display: 'standalone',
        background_color: '#FAF5EC',
        theme_color: '#141210',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    css: false,
    globals: true,
    // The default `forks` pool times out spawning worker processes in this
    // sandboxed dev environment; `threads` runs reliably instead.
    pool: 'threads',
  },
});
