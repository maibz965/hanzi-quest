import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// `vite build --mode artifact` makes a preview that runs inside a claude.ai artifact frame:
// relative paths, no service worker, in-memory routing, strokes in one file.
export default defineConfig(({ mode }) => ({
  base: mode === 'artifact' ? './' : '/',
  build: { outDir: mode === 'artifact' ? 'dist-artifact' : 'dist' },
  plugins: [
    react(),
    mode !== 'artifact' && VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Hanzi Quest',
        short_name: 'Hanzi Quest',
        description: 'Practise LPC2107 Chinese: strokes, pinyin, vocab, sentences and dialogues',
        theme_color: '#1a0d0f',
        background_color: '#1a0d0f',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // app shell + every stroke-order file, so practice works offline
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}', 'strokes/*.json'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: { cacheName: 'google-fonts', expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 365 } },
          },
        ],
      },
    }),
  ],
}))
