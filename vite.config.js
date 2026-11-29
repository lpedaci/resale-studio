import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

// Se publica en https://lpedaci.github.io/resale-studio/ (sitio estático; los datos no salen del dispositivo).
export default defineConfig({
  base: '/resale-studio/',
  define: {
    'import.meta.env.VITE_VERSION': JSON.stringify(version),
  },
  server: { port: 3000, strictPort: true },
  preview: { port: 4173, strictPort: true },
  build: {
    target: 'es2022',
  },
  plugins: [
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      filename: 'sw.js',
      manifestFilename: 'manifest.webmanifest',
      includeAssets: ['iconos/*.svg', 'iconos/apple-touch-icon.png'],
      manifest: {
        id: '/resale-studio/',
        name: 'Resale Studio',
        short_name: 'Resale Studio',
        description: 'Preparar y publicar prendas de moda circular en tandas, desde el celular.',
        lang: 'es-AR',
        dir: 'ltr',
        start_url: '/resale-studio/#/tanda',
        scope: '/resale-studio/',
        display: 'standalone',
        orientation: 'any',
        background_color: '#ffffff',
        theme_color: '#ffffff',
        categories: ['productivity', 'shopping'],
        icons: [
          { src: 'iconos/icono-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'iconos/icono-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'iconos/icono-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // App, tipografías e íconos quedan en caché para usar sin conexión.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'],
        // Tesseract (unos 9 MB por dispositivo) no se baja al instalar: se guarda la primera vez que se lee una etiqueta.
        globIgnores: ['tesseract/**'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/tesseract/'),
            handler: 'CacheFirst',
            options: { cacheName: 'resale-tesseract', expiration: { maxEntries: 20 } },
          },
        ],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});
