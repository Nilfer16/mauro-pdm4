// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// URL final del sitio. Se usa para canonical, Open Graph y sitemap.
export const SITE_URL = 'https://maurito.triweb.com.ar';

/** Solo en local: Vite no sirve el index.html de una carpeta de public/. Vercel sí, así que en producción no hace falta. */
/** @type {import('vite').Plugin} */
const antesEnLocal = {
  name: 'antes-en-local',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (req.url === '/antes' || req.url === '/antes/') req.url = '/antes/index.html';
      next();
    });
  },
};

export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'ignore',
  integrations: [sitemap()],
  image: {
    // Todas las imágenes se optimizan en el build con sharp (AVIF + WebP).
    responsiveStyles: false,
  },
  build: {
    inlineStylesheets: 'auto',
  },
  compressHTML: true,
  vite: { plugins: [antesEnLocal] },
});
