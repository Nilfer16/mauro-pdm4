// Video corto de celular (390×844): el final del estadio 3D (victoria), el reloj de los 45 segundos y «Cargá el golpe»
// hasta el K.O. Necesita `npm run preview` (o `npm run dev`) corriendo. Usa Edge o Chrome instalados.
// Uso: node scripts/video.mjs [--url=http://localhost:4321]
import { chromium } from 'playwright-core';
import { mkdir, rename, readdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true]));
const url = args.url || 'http://localhost:4321';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = path.join(raiz, '..', 'capturas');
const tmp = path.join(base, 'video-tmp');
await rm(tmp, { recursive: true, force: true });
await mkdir(tmp, { recursive: true });
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const W = 390, H = 844;

let browser;
for (const channel of ['msedge', 'chrome']) {
  try { browser = await chromium.launch({ channel, args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); break; } catch { /* siguiente */ }
}
if (!browser) throw new Error('No se encontró Edge ni Chrome instalados.');
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, recordVideo: { dir: tmp, size: { width: W, height: H } } });
await ctx.addInitScript(() => { try { sessionStorage.setItem('intro-vista', '1'); } catch {} });
const page = await ctx.newPage();
await page.goto(url, { waitUntil: 'networkidle' });
await espera(4500); // hero: nombre + sello GANADOR

const inicio = (id) => page.evaluate((i) => { const s = document.getElementById(i); const c = s.parentElement?.classList.contains('pin-spacer') ? s.parentElement : s; return c.getBoundingClientRect().top + scrollY; }, id);
/** Scroll parejo de y0 a y1 en ms milisegundos. */
const deslizar = async (y0, y1, ms) => {
  const pasos = Math.round(ms / 33);
  for (let i = 0; i <= pasos; i++) { await page.evaluate((y) => window.scrollTo(0, y), y0 + (y1 - y0) * (i / pasos)); await espera(33); }
};

// 1) Estadio: el tramo final hasta la victoria.
const est = await inicio('estadio');
await page.evaluate((y) => window.scrollTo(0, y), est + H * 1.9);
await espera(2500);
await deslizar(est + H * 1.9, est + H * 3.15, 3500);
await espera(3500); // flash, GANADOR, cinturón, confeti

// 2) Los 45 segundos.
const ko = await inicio('ko');
await page.evaluate((y) => window.scrollTo(0, y - 2), ko);
await espera(1200);
await deslizar(ko, ko + H * 0.9, 4500);
await espera(2500);

// 3) Cargá el golpe: mantener apretado hasta el K.O.
await page.evaluate(() => document.getElementById('golpe').scrollIntoView());
await espera(1200);
const b = await page.locator('[data-golpe-boton]').boundingBox();
const cdp = await ctx.newCDPSession(page);
await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }] });
await espera(5000);
await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
await espera(1500);

await ctx.close();
await browser.close();
const [archivo] = await readdir(tmp);
const salida = path.join(base, 'video-celular-estadio-reloj-golpe.webm');
await rename(path.join(tmp, archivo), salida);
await rm(tmp, { recursive: true, force: true });
console.log('Video:', salida);
