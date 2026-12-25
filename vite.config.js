import { createHash } from 'node:crypto';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import react from '@vitejs/plugin-react';

// 🔒 Política de contenido (CSP) de la versión publicada: solo corre el código de la app, y solo se conecta con lo que usa.
// Si algo nuevo necesita otro servidor, se agrega aquí (si no, el navegador lo bloquea; lo revisa `npm run dist:revisar`).
// En `npm run dev` no va: Vite necesita sus propios scripts. El trabajador de Whisper (voz-trabajador.js) no la hereda.
const CONECTA = ['https://*.supabase.co', 'wss://*.supabase.co', 'https://api.anthropic.com', 'https://script.google.com', 'https://script.googleusercontent.com'];
const politica = () => ({
  name: 'rutina-csp',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler(html) {
      const huellas = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1].replace(/\r\n?/g, '\n')).digest('base64')}'`);
      const csp = ["default-src 'self'", `script-src 'self' ${huellas.join(' ')}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self' data:",
        "media-src 'self' data: blob:", `connect-src 'self' data: blob: ${CONECTA.join(' ')}`, "worker-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'"].join('; ');
      return html.replace(/(<meta charset="utf-8">)/i, `$1\n    <meta http-equiv="Content-Security-Policy" content="${csp}">`);
    },
  },
});

export default defineConfig({
  // Rutas relativas: funciona en la raíz de un dominio o en una subcarpeta (GitHub Pages)
  base: './',
  // Lo de React se prepara al arrancar el servidor de desarrollo (no cambia la versión publicada)
  optimizeDeps: { include: ['react', 'react-dom/client', '@mui/material', '@mui/material/styles', '@emotion/react', '@emotion/styled'] },
  build: {
    rollupOptions: {
      output: {
        // Los textos de cursos y libros (más de la mitad del peso) van en archivos aparte: al publicar un cambio
        // de la app, el celular no los vuelve a descargar. Siguen guardados al instalar, así que todo funciona sin señal
        manualChunks(id) {
          const ruta = id.replace(/\\/g, '/');
          if (ruta.includes('/src/cursos/')) return 'cursos';
          if (ruta.includes('/src/libros/')) return 'libros';
          // La librería de la nube cambia poco: aparte, el celular no la vuelve a bajar con cada versión de la app
          if (ruta.includes('/node_modules/@supabase/')) return 'nube';
        },
      },
    },
  },
  // 🎙️ Audio a texto: el trabajador de Whisper (src/voz-trabajador.js) es un módulo (baja la librería con import())
  worker: { format: 'es' },
  plugins: [
    politica(),
    // Solo para las pantallas migradas a React (src/react)
    react({ include: /src[\\/]react[\\/].*\.[jt]sx?$/ }),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Rutina diaria',
        short_name: 'Rutina',
        description: 'Mañana, metas del día, gym y sesiones guiadas.',
        lang: 'es',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#101418',
        background_color: '#101418',
        icons: [
          { src: 'icons/icono-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icono-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icono-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Queda guardado al instalar: la app funciona sin señal en el gym (menos lo de globIgnores, hasta abrirlo una vez)
        globPatterns: ['**/*.{html,js,css,png,svg,webp,woff2}'],
        // Lo pesado que casi no se usa se baja y queda guardado la primera vez que se abre: los mapas de 🗺️ Lugares y el
        // lector de PDF del extracto del banco (unos 1,5 MB menos para cada equipo)
        globIgnores: ['**/assets/{mundo,colombia,brasil,antioquia,pdf}-*.js'],
        navigateFallback: null,
        // 🎙️ La librería de Whisper (transformers.js y su motor wasm, de jsDelivr con versión fija) queda guardada la
        // primera vez que se usa, para pasar audios a texto sin señal. El modelo lo guarda la librería en su propia caché
        runtimeCaching: [{
          urlPattern: /^https:\/\/cdn\.jsdelivr\.net\/npm\/(@huggingface\/transformers|onnxruntime-web)@/,
          handler: 'CacheFirst',
          options: { cacheName: 'voz-libreria', expiration: { maxEntries: 30 }, cacheableResponse: { statuses: [0, 200] } },
        }, {
          urlPattern: /\/assets\/((mundo|colombia|brasil|antioquia|pdf)-[^/]+\.js|pdf\.worker[^/]+\.mjs)$/,
          handler: 'CacheFirst',
          options: { cacheName: 'al-usarlo', expiration: { maxEntries: 12 }, cacheableResponse: { statuses: [200] } },
        }],
      },
    }),
  ],
});
