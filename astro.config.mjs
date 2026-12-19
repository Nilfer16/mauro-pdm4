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

// Ruta base: «/» en Vercel. La copia de GitHub Pages (nilfer16.github.io/mauro-pdm4) se compila con BASE_PATH=/mauro-pdm4/.
const BASE = process.env.BASE_PATH || '/';

export default defineConfig({
  site: SITE_URL,
  base: BASE,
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
