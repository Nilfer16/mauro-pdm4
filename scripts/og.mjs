// Genera public/og.png (1200×630) renderizando og/og.html con Playwright.
// Usa Microsoft Edge o Google Chrome instalados (no descarga navegadores).
// Uso: npm run og
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const plantilla = pathToFileURL(path.join(raiz, 'og', 'og.html')).href;
const salida = path.join(raiz, 'public', 'og.png');

async function abrir() {
  for (const channel of ['msedge', 'chrome']) {
    try { return await chromium.launch({ channel }); } catch { /* probar el siguiente */ }
  }
  throw new Error('No se encontró Edge ni Chrome instalados.');
}

const browser = await abrir();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.goto(plantilla, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
const captura = await page.screenshot({ type: 'png' });
await browser.close();

// PNG con paleta: WhatsApp y otras apps a veces no muestran previews de más de ~300 KB.
const info = await sharp(captura).png({ palette: true, colors: 128, dither: 0.5, effort: 10 }).toFile(salida);
console.log('OG generada:', path.relative(raiz, salida), `${info.width}×${info.height}`, `${Math.round(info.size / 1024)} KB`);
