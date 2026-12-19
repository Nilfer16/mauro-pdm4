// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// URL final del sitio. Se usa para canonical, Open Graph y sitemap.
export const SITE_URL = 'https://maurito.triweb.com.ar';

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
});
