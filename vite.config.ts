import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: { navigateFallbackDenylist: [/\/lembretes\//], globIgnores: ['lembretes/**'] },
      includeAssets: ['icons/apple-touch-icon.png'],
      manifest: {
        name: 'Controle Financeiro',
        short_name: 'Finanças',
        description: 'Controle financeiro pessoal — por Renon Martins',
        lang: 'pt-BR',
        display: 'standalone',
        start_url: './',
        scope: './',
        background_color: '#1b1a18',
        theme_color: '#1b1a18',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
  },
});
