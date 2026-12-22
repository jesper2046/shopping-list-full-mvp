import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icons/apple-touch-icon.png'],
      manifest: {
        name: 'The List',
        short_name: 'The List',
        lang: 'sv',
        id: '/',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#0a0a0a',
        theme_color: '#0a0a0a',
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  server: {
    port: 5173,
    host: '0.0.0.0',
    allowedHosts: ['advisor-creature-farmers-typically.trycloudflare.com', 'requests-children-underwear-casino.trycloudflare.com', 'wiley-ink-valued-officially.trycloudflare.com', 'ids-win-webpage-advocate.trycloudflare.com', 'tariff-begun-stolen-achievement.trycloudflare.com', 'a8ad139261bb61c4-217-31-181-218.serveousercontent.com', '970ed057401cd3de-217-31-181-218.serveousercontent.com', '8c4217e2f1372089-217-31-181-218.serveousercontent.com', 'gorgeous-shots-apply-lodging.trycloudflare.com', 'speak-mapping-sit-parameter.trycloudflare.com', 'entry-saved-schedules-duck.trycloudflare.com', 'wood-copyright-date-basename.trycloudflare.com', '272a888439a52ecd-217-31-181-218.serveousercontent.com', 'clouds-asp-functions-readily.trycloudflare.com'],
    proxy: {
      '/api': 'http://localhost:8000',
    },
  },
  preview: {
    port: 4174,
    strictPort: true,
    host: '0.0.0.0',
    allowedHosts: ['advisor-creature-farmers-typically.trycloudflare.com', 'requests-children-underwear-casino.trycloudflare.com', 'wiley-ink-valued-officially.trycloudflare.com', 'ids-win-webpage-advocate.trycloudflare.com', 'tariff-begun-stolen-achievement.trycloudflare.com', 'a8ad139261bb61c4-217-31-181-218.serveousercontent.com', '970ed057401cd3de-217-31-181-218.serveousercontent.com', '8c4217e2f1372089-217-31-181-218.serveousercontent.com', 'gorgeous-shots-apply-lodging.trycloudflare.com', 'speak-mapping-sit-parameter.trycloudflare.com', 'entry-saved-schedules-duck.trycloudflare.com', 'wood-copyright-date-basename.trycloudflare.com', '272a888439a52ecd-217-31-181-218.serveousercontent.com', 'clouds-asp-functions-readily.trycloudflare.com'],
    proxy: {
      '/api': 'http://localhost:8000',
    },
  },
});
