import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const apiRoot = env.VITE_API_URL || 'http://localhost:5000';
  const parsedApiRoot = new URL(apiRoot, 'http://localhost:5173');
  const apiPath = parsedApiRoot.pathname.replace(/\/+$/, '');
  const apiPrefix = /\/api$/i.test(apiPath) ? apiPath : `${apiPath}/api`;
  const apiOriginPattern = apiRoot.startsWith('/')
    ? '^https?://[^/]+'
    : `^${escapeRegex(parsedApiRoot.origin)}`;
  const publicPathPattern = `^${apiPrefix}/(?:calendar/(?:today|month/|convert|bahire-hasab/)|holidays/)`;
  const publicApiRoute = new Function(
    `return ({ url, request }) =>
      (url.origin === self.location.origin || new RegExp(${JSON.stringify(apiOriginPattern)}).test(url.origin)) &&
      request.method === 'GET' &&
      !request.headers.has('authorization') &&
      new RegExp(${JSON.stringify(publicPathPattern)}).test(url.pathname);`,
  )();

  return {
    plugins: [
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
        manifest: {
          name: 'Melkam Ethiopian Calendar',
          short_name: 'Melkam',
          description: 'Ethiopian and Gregorian calendar, holidays, date conversion, and private events.',
          theme_color: '#18543f',
          background_color: '#f7f8f5',
          display: 'standalone',
          orientation: 'any',
          start_url: '/',
          scope: '/',
          icons: [
            { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,webmanifest}'],
          navigateFallback: '/index.html',
          runtimeCaching: [
            {
              urlPattern: publicApiRoute,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'public-calendar-calculations',
                networkTimeoutSeconds: 3,
                expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 30 },
              },
            },
          ],
        },
      }),
    ],
    server: {
      host: '0.0.0.0',
      port: 5173,
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:5000',
          changeOrigin: true,
        },
      },
    },
    preview: {
      host: '0.0.0.0',
      port: 5173,
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:5000',
          changeOrigin: true,
        },
      },
    },
  };
});
