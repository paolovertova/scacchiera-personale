/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// BASE_PATH permette di pubblicare sia su GitHub Pages (sottocartella) sia su Firebase (radice).
const base = process.env.BASE_PATH ?? '/'

export default defineConfig({
  base,
  // data di pubblicazione, per vedere nell'app quale versione è caricata
  define: { 'import.meta.env.VITE_VERSIONE': JSON.stringify(new Date().toISOString()) },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['franci.webp', 'icone/apple-touch-icon.png', 'icone/icona-192.png'],
      manifest: {
        name: 'Scacchiera Personale',
        short_name: 'Scacchiera',
        description: 'Impara dai tuoi errori a scacchi',
        lang: 'it',
        theme_color: '#0e1012',
        background_color: '#0e1012',
        display: 'standalone',
        orientation: 'any',
        start_url: '.',
        scope: '.',
        icons: [
          { src: 'icone/icona-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone/icona-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone/icona-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,wasm}', '**/*-latin-*.woff2'],
        // gli esercizi di Lichess per tema: si scaricano quando servono e restano disponibili anche offline
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/puzzle/') && url.pathname.endsWith('.json'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'puzzle-lichess', expiration: { maxEntries: 60 } },
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
})
