import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // The provided public/manifest.webmanifest is served as-is
      manifest: false,
      includeManifestIcons: false,
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'safari-pinned-tab.svg', 'browserconfig.xml', 'icons/*.{png,svg}', 'logo/*.svg', 'windows/*.png'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,xml,webmanifest,woff2}'],
        globIgnores: ['android/**', 'apple/**', 'windows/**'],
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'fonts' },
          },
        ],
      },
    }),
  ],
  server: { port: 5173 },
  test: { environment: 'node' },
})
