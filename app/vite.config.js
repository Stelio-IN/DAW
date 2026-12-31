import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      manifest: {
        id: '/',
        name: 'Crocs Mozambique',
        short_name: 'Crocs MZ',
        description: 'Loja Crocs Mozambique',
        lang: 'pt-MZ',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#568f0a',
        icons: [
          { src: '/pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
      workbox: {
        globPatterns: [
          'index.html',
          'registerSW.js',
          'assets/**/*.{js,css,png,svg,webp,avif}',
          'pwa-*.png',
        ],
        navigateFallbackDenylist: [/^\/api(?:\/|$)/],
      },
    }),
  ],
})
