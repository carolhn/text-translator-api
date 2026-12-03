import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const envDir = path.resolve(import.meta.dirname, '../..');
  const env = loadEnv(mode, envDir, 'VITE_');

  const apiUrl = (env.VITE_API_URL ?? 'http://localhost:3333').replace(/\/+$/, '');

  const languagesUrl = `${apiUrl}/languages`;

  return {
    plugins: [
      react(),
      tailwindcss(),

      VitePWA({
        registerType: 'prompt',
        injectRegister: false,

        includeAssets: ['icons/*.png'],

        manifest: {
          id: '/',
          name: 'Text Translator',
          short_name: 'Translator',
          description: 'Traduza textos entre dezenas de idiomas.',
          lang: 'pt-BR',
          theme_color: '#171717',
          background_color: '#ffffff',
          display: 'standalone',
          start_url: '/',
          scope: '/',

          icons: [
            {
              src: '/icons/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/icons/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/icons/maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },

        workbox: {
          cleanupOutdatedCaches: true,

          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],

          navigateFallback: 'index.html',

          runtimeCaching: [
            {
              urlPattern: new RegExp(`^${languagesUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`),

              handler: 'NetworkFirst',
              method: 'GET',

              options: {
                cacheName: 'translator-languages-v1',
                networkTimeoutSeconds: 5,

                expiration: {
                  maxEntries: 1,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },

                cacheableResponse: {
                  statuses: [200],
                },
              },
            },
          ],
        },
      }),
    ],

    envDir,

    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
  };
});
