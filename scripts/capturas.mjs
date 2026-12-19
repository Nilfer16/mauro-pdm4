// Capturas de cada sección en 375, 390, 768 y 1440 px (hero en estado Mauro, pincel y Modo pelea)
// y, con --video, un video del scroll completo en celular y escritorio.
// Necesita `npm run preview` (o `npm run dev`) corriendo. Usa Edge o Chrome instalados.
// Uso: node scripts/capturas.mjs [--reduce] [--dpr=2] [--video] [--anchos=390,1440] [--url=http://localhost:4321]
import { chromium } from 'playwright-core';
import { mkdir, rename, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true]));
const url = args.url || 'http://localhost:4321';
const dpr = Number(args.dpr || 1);
const reduce = Boolean(args.reduce);
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = path.join(raiz, '..', 'capturas');
const dir = path.join(base, reduce ? 'sin-movimiento' : 'con-movimiento');
await mkdir(dir, { recursive: true });
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

const todos = { 375: 812, 390: 844, 768: 1024, 1440: 900 };
const anchos = (args.anchos ? String(args.anchos).split(',').map(Number) : Object.keys(todos).map(Number)).map((w) => [w, todos[w] ?? 900]);
// [nombre, id, desplazamiento en pantallas desde el inicio de la sección]
const tomas = [
  ['02-estadio-tribuna', 'estadio', 0.15], ['02-estadio-ring', 'estadio', 2.45], ['02-estadio-victoria', 'estadio', 3.15],
  ['03-rounds', 'historia', 0.1], ['03-rounds-final', 'historia', 0.95],
  ['04-numeros', 'numeros', 0.25], ['05-miedo', 'la-pelea', 0.2], ['05-miedo-venda', 'la-pelea', 1.3],
  ['06-cara-a-cara', 'cara-a-cara', 0.55], ['07-golpe', 'golpe', 0.2],
  ['08-ko-reloj', 'ko', 0.36], ['08-ko-final', 'ko', 0.88], ['08-ko-clip', 'ko', 1.35], ['09-seguilo', 'seguilo', 0], ['10-pie', 'pie', 0],
];

let browser;
for (const channel of ['msedge', 'chrome']) {
  try { browser = await chromium.launch({ channel, args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); break; } catch { /* siguiente */ }
}
if (!browser) throw new Error('No se encontró Edge ni Chrome instalados.');

const reporte = [];
for (const [w, h] of anchos) {
  const movil = w < 768;
  const video = args.video && !reduce ? { dir: path.join(base, 'video-tmp'), size: { width: w, height: h } } : undefined;
  const ctx = await browser.newContext({
    viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: movil, hasTouch: movil,
    reducedMotion: reduce ? 'reduce' : 'no-preference', recordVideo: video,
  });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await espera(3800); // intro + golpe del nombre (+ demo del pincel en celular)

  const toma = async (nombre) => page.screenshot({ path: path.join(dir, `${w}-${nombre}.png`) });
  await toma('01-hero-mauro');
  // Pincel: una pasada sobre el pecho.
  const fig = await page.locator('[data-revelar]').boundingBox();
  if (fig && !reduce) {
    const puntoEn = (i) => ({ x: fig.x + fig.width * (0.3 + i * 0.035), y: fig.y + fig.height * (0.42 + Math.sin(i / 2) * 0.06) });
    if (movil) {
      // Dedo real (CDP): arrastrar sobre el pecho de Mauro.
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [puntoEn(0)] });
      for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [puntoEn(i)] }); await espera(16); }
      await toma('01-hero-pincel');
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      for (let i = 0; i <= 12; i++) await page.mouse.move(puntoEn(i).x, puntoEn(i).y);
      await espera(120);
      await toma('01-hero-pincel');
    }
  }
  await page.locator('[data-modo]').click();
  await espera(1400);
  await toma('01-hero-modo-pelea');
  await page.locator('[data-modo]').click();
  if (w < 1360) {
    // Menú abierto (celular y tablet).
    await page.locator('[data-abrir]').click();
    await espera(600);
    await toma('00-menu');
    await page.locator('[data-cerrar]').click();
    await espera(600);
  }
  await page.mouse.move(2, 2);

  const tops = await page.evaluate(() => {
    const o = {};
    document.querySelectorAll('[id], footer').forEach((el) => {
      const pin = el.parentElement?.classList.contains('pin-spacer') ? el.parentElement : el;
      o[el.id || el.tagName.toLowerCase()] = pin.getBoundingClientRect().top + window.scrollY;
    });
    o.pie = o.footer;
    return o;
  });
  for (const [nombre, id, pantallas] of tomas) {
    if (reduce && nombre.startsWith('02-estadio-') && nombre !== '02-estadio-tribuna') continue;
    await page.evaluate((y) => window.scrollTo(0, y), tops[id] + pantallas * h);
    await espera(nombre.startsWith('02') || nombre.startsWith('09') || nombre.startsWith('08') ? 3200 : 1300);
    await toma(nombre);
  }
  const medidas = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  reporte.push({ ancho: w, ...medidas, scrollHorizontal: medidas.sw > medidas.cw });

  if (video) {
    // Video: del inicio al final con scroll continuo.
    await page.evaluate(() => window.scrollTo(0, 0));
    await espera(800);
    const alto = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < alto; y += Math.round(h / 28)) { await page.mouse.wheel(0, Math.round(h / 28)); await espera(30); }
    await espera(800);
  }
  await ctx.close();
  if (video) {
    const tmp = path.join(base, 'video-tmp');
    const [archivo] = await readdir(tmp);
    if (archivo) await rename(path.join(tmp, archivo), path.join(base, `scroll-${movil ? 'celular' : 'escritorio'}-${w}.webm`));
  }
}
await browser.close();
console.table(reporte);
console.log('Capturas en', path.relative(raiz, dir));
