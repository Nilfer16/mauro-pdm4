// Pruebas de celular y escritorio en WebKit (Safari) y Chromium (Edge), a 375, 390, 768 y 1440 px.
// Cubre: Modo pelea (píxeles reales de la foto con guantes en pantalla), pincel con el dedo (sobre Mauro no scrollea,
// fuera sí), menú (abrir, ir a cada capítulo, cerrar con X / Escape / atrás, después de scrollear y dentro de un pin),
// «Cargá el golpe» y que no haya scroll horizontal.
// Necesita `npm run preview` corriendo. Uso: node scripts/pruebas.mjs [--motores=webkit,chromium] [--anchos=375,390]
import { webkit, chromium } from 'playwright-core';
import sharp from 'sharp';

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true]));
const URL = args.url || 'http://localhost:4321/';
const motores = String(args.motores || 'webkit,chromium').split(',');
const anchos = String(args.anchos || '375,390,768,1440').split(',').map(Number);
const ALTOS = { 375: 812, 390: 844, 768: 1024, 1440: 900 };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

const resultados = [];
const ok = (motor, ancho, prueba, paso, detalle = '') => {
  resultados.push({ motor, ancho, prueba, paso, detalle });
  console.log(`${paso ? 'OK   ' : 'FALLA'} [${motor} ${ancho}] ${prueba}${detalle ? ' — ' + detalle : ''}`);
};

/** Cuántos píxeles «rojo guante» hay en la franja de los guantes (captura real de la pantalla).
 *  Se ocultan antes las indicaciones rojas («Pasá el dedo», pista) para no contarlas. */
async function rojosEnFigura(page) {
  await page.evaluate(() => document.querySelectorAll('[data-pista], [data-dedo-pista]').forEach((e) => e.classList.add('oculta')));
  await espera(450);
  const c = await page.locator('[data-revelar]').boundingBox();
  const caja = { x: c.x, y: c.y + c.height * 0.45, width: c.width, height: c.height * 0.22 };
  const png = await page.screenshot({ clip: caja });
  const { data, info } = await sharp(png).resize(120).raw().toBuffer({ resolveWithObject: true });
  let n = 0;
  for (let i = 0; i < data.length; i += info.channels) if (data[i] > 150 && data[i + 1] < 70 && data[i + 2] < 80) n++;
  return n;
}

/** Punto de pantalla para una fracción de la figura. */
async function punto(page, fx, fy) {
  const c = await page.locator('[data-revelar]').boundingBox();
  return { x: c.x + c.width * fx, y: c.y + c.height * fy };
}

async function probar(motor, ancho) {
  const movil = ancho < 768;
  const browser = motor === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'msedge' });
  const ctx = await browser.newContext({ viewport: { width: ancho, height: ALTOS[ancho] }, isMobile: motor === 'chromium' ? movil : undefined, hasTouch: movil, deviceScaleFactor: movil ? 3 : 1 });
  await ctx.addInitScript(() => { try { sessionStorage.setItem('intro-vista', '1'); } catch {} }); // sin intro, para ir más rápido
  const page = await ctx.newPage();
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  await page.goto(URL, { waitUntil: 'networkidle' });
  await espera(3500); // pregunta + tachado + nombre

  /* ---------- Modo pelea ---------- */
  await page.evaluate(() => window.scrollTo(0, 0));
  await espera(300);
  const rojosAntes = await rojosEnFigura(page);
  await (movil ? page.locator('[data-modo]').tap() : page.locator('[data-modo]').click());
  await espera(1300);
  const rojosDespues = await rojosEnFigura(page);
  const pressed = await page.locator('[data-modo]').getAttribute('aria-pressed');
  ok(motor, ancho, 'Modo pelea muestra la foto con guantes', pressed === 'true' && rojosDespues > rojosAntes + 40, `rojos ${rojosAntes} → ${rojosDespues}, aria-pressed=${pressed}`);
  if (movil) {
    // Al girar el teléfono: sigue visible.
    await page.setViewportSize({ width: ALTOS[ancho], height: ancho });
    await espera(900);
    const rojosGirado = await rojosEnFigura(page);
    ok(motor, ancho, 'Modo pelea sigue visible al girar el teléfono', rojosGirado > 40, `rojos ${rojosGirado}`);
    await page.setViewportSize({ width: ancho, height: ALTOS[ancho] });
    await espera(900);
  }
  await (movil ? page.locator('[data-modo]').tap() : page.locator('[data-modo]').click());
  await espera(900);

  /* ---------- Pincel con el dedo ---------- */
  if (movil) {
    // Caso reportado en iPhone: entrar sin tocar, esperar a que aparezca «Pasá el dedo» y recién ahí tocar a Mauro.
    await page.evaluate(() => window.scrollTo(0, 0));
    let manito = false;
    for (let i = 0; i < 40 && !manito; i++) { await espera(250); manito = await page.evaluate(() => document.querySelector('[data-dedo-pista]').classList.contains('visible')); }
    await espera(1500); // que se apague la demostración
    const pechoT = await punto(page, 0.5, 0.42);
    await page.touchscreen.tap(pechoT.x, pechoT.y);
    await espera(150);
    const trasManito = await page.evaluate(() => {
      const c = document.querySelector('[data-lienzo]');
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let n = 0; for (let i = 3; i < d.length; i += 32) if (d[i] > 10) n++;
      return { pintado: n, manitoOculta: document.querySelector('[data-dedo-pista]').classList.contains('oculta') };
    });
    ok(motor, ancho, 'Pincel: después de que aparece «Pasá el dedo», tocar a Mauro pinta', manito && trasManito.pintado > 50 && trasManito.manitoOculta, JSON.stringify({ manito, ...trasManito }));
    await espera(1300);
    // Qué toques frenan el scroll (preventDefault): sobre el pecho sí; en un costado transparente, no.
    const pruebaToque = async (fx, fy) => {
      const p = await punto(page, fx, fy);
      return page.evaluate(({ x, y }) => {
        const el = document.elementFromPoint(x, y);
        if (!el) return null;
        let t;
        try { t = new Touch({ identifier: Date.now(), target: el, clientX: x, clientY: y }); } catch { return 'sin-Touch'; }
        const ev = new TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [t], targetTouches: [t], changedTouches: [t] });
        el.dispatchEvent(ev);
        el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], targetTouches: [], changedTouches: [t] }));
        return ev.defaultPrevented;
      }, p);
    };
    const enPecho = await pruebaToque(0.5, 0.42);
    const enCostado = await pruebaToque(0.04, 0.2);
    if (enPecho === 'sin-Touch') ok(motor, ancho, 'Pincel: toques sintéticos', true, 'este motor no permite crear Touch desde JS; se prueba en Chromium con toques reales');
    else {
      ok(motor, ancho, 'Pincel: tocar el cuerpo frena el scroll (el dedo pinta)', enPecho === true, `defaultPrevented=${enPecho}`);
      ok(motor, ancho, 'Pincel: tocar fuera del cuerpo deja scrollear', enCostado === false, `defaultPrevented=${enCostado}`);
    }

    if (motor === 'chromium') {
      // Toques reales (CDP): arrastrar sobre Mauro no mueve la página; arrastrar fuera, sí.
      const cdp = await ctx.newCDPSession(page);
      const arrastrar = async (desde, hasta) => {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: desde.x, y: desde.y }] });
        for (let i = 1; i <= 12; i++) {
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: desde.x + (hasta.x - desde.x) * i / 12, y: desde.y + (hasta.y - desde.y) * i / 12 }] });
          await espera(16);
        }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await espera(700);
      };
      await page.evaluate(() => window.scrollTo(0, 0));
      await espera(400);
      const pecho = await punto(page, 0.5, 0.45);
      await arrastrar(pecho, { x: pecho.x - 40, y: pecho.y - 160 });
      const yPintando = await page.evaluate(() => window.scrollY);
      const pintado = await page.evaluate(() => {
        const c = document.querySelector('[data-lienzo]');
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        let n = 0; for (let i = 3; i < d.length; i += 32) if (d[i] > 10) n++;
        return n;
      });
      ok(motor, ancho, 'Pincel real: arrastrar sobre Mauro pinta y NO scrollea', yPintando < 5 && pintado > 50, `scrollY=${yPintando}, píxeles pintados=${pintado}`);
      // Panza/piernas: quedan debajo del texto «MAURO STENDEL»; el toque tiene que llegar igual a la figura.
      await espera(1300);
      const panza = await punto(page, 0.5, 0.78);
      await arrastrar(panza, { x: panza.x + 30, y: panza.y - 60 });
      const yPanza = await page.evaluate(() => window.scrollY);
      ok(motor, ancho, 'Pincel real: debajo del texto (panza/piernas) también pinta y no scrollea', yPanza < 5, `scrollY=${yPanza}`);
      const costado = { x: 6, y: pecho.y };
      await arrastrar(costado, { x: 6, y: pecho.y - 220 });
      const yCostado = await page.evaluate(() => window.scrollY);
      ok(motor, ancho, 'Pincel real: arrastrar fuera de Mauro SÍ scrollea', yCostado > 40, `scrollY=${yCostado}`);
      // Toque corto (sin arrastrar) sobre el pecho: no rompe nada.
      await page.evaluate(() => window.scrollTo(0, 0));
      await espera(300);
      await page.touchscreen.tap(pecho.x, pecho.y);
      await espera(400);
      const yTap = await page.evaluate(() => window.scrollY);
      ok(motor, ancho, 'Pincel real: un toque corto no rompe nada', yTap < 5 && errores.length === 0, `scrollY=${yTap}, errores=${errores.length}`);
    }
    // La manito «Pasá el dedo» existe y se oculta al pintar.
    const dedoOculto = await page.locator('[data-dedo-pista]').evaluate((el) => el.classList.contains('oculta'));
    ok(motor, ancho, '«Pasá el dedo» se oculta después de pintar', motor !== 'chromium' || dedoOculto, `oculta=${dedoOculto}`);
  }

  /* ---------- Menú (debajo de 1360 px) ---------- */
  if (ancho < 1360) {
    const abrir = page.locator('[data-abrir]');
    const visible = async () => page.evaluate(() => {
      const m = document.querySelector('[data-menu]');
      if (!m || m.hidden) return { ok: false, motivo: 'oculto' };
      const r = m.getBoundingClientRect();
      const a = m.querySelector('.menu__lista a');
      const ra = a.getBoundingClientRect();
      const arriba = document.elementFromPoint(ra.left + 20, ra.top + ra.height / 2);
      return { ok: r.height >= innerHeight - 2 && r.width >= innerWidth - 2 && Boolean(arriba && a.contains(arriba)), alto: Math.round(r.height), arriba: arriba?.tagName };
    });
    const tocar = async (loc) => (movil ? loc.tap() : loc.click());

    await page.evaluate(() => window.scrollTo(0, 0));
    await espera(400);
    await tocar(abrir);
    await espera(500);
    let v = await visible();
    ok(motor, ancho, 'Menú: abre con los links visibles (arriba de todo)', v.ok, JSON.stringify(v));
    const ids = await page.locator('[data-menu] .menu__lista a').evaluateAll((as) => as.map((a) => a.hash.slice(1)));
    let fallos = [];
    for (const id of ids) {
      if (!(await visible()).ok) { await tocar(abrir); await espera(450); }
      await tocar(page.locator(`[data-menu] a[href="#${id}"]`));
      await espera(2600);
      const r = await page.evaluate((i) => {
        const el = document.getElementById(i);
        const cont = el.parentElement?.classList.contains('pin-spacer') ? el.parentElement : el;
        return { cerrado: document.querySelector('[data-menu]').hidden, top: Math.round(cont.getBoundingClientRect().top), expanded: document.querySelector('[data-abrir]').getAttribute('aria-expanded') };
      }, id);
      if (!r.cerrado || r.expanded !== 'false' || Math.abs(r.top) > 90) fallos.push(`${id}:${JSON.stringify(r)}`);
    }
    ok(motor, ancho, `Menú: cada capítulo (${ids.length}) cierra y lleva a su sección`, fallos.length === 0, fallos.join(' | '));

    await page.evaluate(() => window.scrollTo(0, 0));
    await espera(500);
    await tocar(abrir); await espera(450);
    await tocar(page.locator('[data-cerrar]')); await espera(450);
    const cerradoX = await page.evaluate(() => ({ hidden: document.querySelector('[data-menu]').hidden, foco: document.activeElement?.hasAttribute('data-abrir') }));
    await tocar(abrir); await espera(450);
    v = await visible();
    ok(motor, ancho, 'Menú: se cierra con la X, devuelve el foco y vuelve a abrir', cerradoX.hidden && cerradoX.foco && v.ok, JSON.stringify({ cerradoX, v }));
    await page.keyboard.press('Escape'); await espera(400);
    ok(motor, ancho, 'Menú: se cierra con Escape', await page.evaluate(() => document.querySelector('[data-menu]').hidden));
    await tocar(abrir); await espera(450);
    await page.goBack(); await espera(600);
    ok(motor, ancho, 'Menú: se cierra con el botón atrás', await page.evaluate(() => document.querySelector('[data-menu]').hidden && location.pathname === '/'));

    // Después de scrollear hasta la mitad y dentro de una sección fijada (pin).
    for (const [nombre, y] of [['a mitad de página', await page.evaluate(() => document.documentElement.scrollHeight / 2)],
      ['dentro de un pin (estadio)', await page.evaluate(() => { const s = document.getElementById('estadio'); const c = s.parentElement?.classList.contains('pin-spacer') ? s.parentElement : s; return c.getBoundingClientRect().top + scrollY + innerHeight; })]]) {
      await page.evaluate((yy) => window.scrollTo(0, yy), y);
      await espera(1200);
      const antes = await page.evaluate(() => Math.round(scrollY));
      await tocar(abrir); await espera(500);
      v = await visible();
      await tocar(page.locator('[data-cerrar]')); await espera(600);
      const despues = await page.evaluate(() => Math.round(scrollY));
      ok(motor, ancho, `Menú ${nombre}: visible y al cerrar vuelve al mismo lugar`, v.ok && Math.abs(despues - antes) < 4, JSON.stringify({ v, antes, despues }));
    }
  }

  /* ---------- Cargá el golpe ---------- */
  const boton = page.locator('[data-golpe-boton]');
  await page.evaluate(() => document.getElementById('golpe').scrollIntoView());
  await espera(1200);
  const cb = await boton.boundingBox();
  if (movil && motor === 'chromium') {
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cb.x + cb.width / 2, y: cb.y + cb.height / 2 }] });
    await espera(1000);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else if (movil) {
    // WebKit: puntero táctil sintético sobre el botón.
    await boton.dispatchEvent('pointerdown', { pointerType: 'touch', pointerId: 7, isPrimary: true });
    await espera(1000);
    await boton.dispatchEvent('pointerup', { pointerType: 'touch', pointerId: 7, isPrimary: true });
  } else {
    await page.mouse.move(cb.x + cb.width / 2, cb.y + cb.height / 2);
    await page.mouse.down(); await espera(1000); await page.mouse.up();
  }
  await espera(1200);
  const potencia = Number(await page.locator('[data-golpe-numero]').textContent());
  ok(motor, ancho, 'Cargá el golpe: mantener ~1 s da una potencia razonable', potencia >= 40 && potencia <= 90, `potencia=${potencia}`);
  const reto = await page.evaluate(() => ({
    veredicto: document.querySelector('[data-golpe-veredicto]').textContent,
    historial: [...document.querySelectorAll('[data-golpe-lista] li')].map((li) => li.textContent),
    visible: !document.querySelector('[data-golpe-historial]').hidden,
  }));
  ok(motor, ancho, 'Reto del 99: veredicto y el golpe queda en el historial', reto.visible && reto.historial[0] === String(potencia) && /faltaron|Clavado|pasaste/.test(reto.veredicto), JSON.stringify(reto));
  // Apretar de más: llega a 100 y «te pasaste».
  if (!movil) {
    await page.mouse.move(cb.x + cb.width / 2, cb.y + cb.height / 2);
    await page.mouse.down(); await espera(2600); await page.mouse.up();
    await espera(900);
    const pasado = await page.evaluate(() => ({ n: document.querySelector('[data-golpe-numero]').textContent, v: document.querySelector('[data-golpe-veredicto]').textContent, total: document.querySelectorAll('[data-golpe-lista] li').length }));
    ok(motor, ancho, 'Reto del 99: apretar de más da 100 y «Te pasaste»', pasado.n === '100' && /pasaste/.test(pasado.v) && pasado.total >= 2, JSON.stringify(pasado));

    // Mantener en 100 sin soltar: la máquina se rompe; el próximo toque la arregla.
    await page.mouse.down(); await espera(4600); // se rompe a los 3,3 s y la animación del número termina ~0,4 s después
    const rota = await page.evaluate(() => ({ n: document.querySelector('[data-golpe-numero]').textContent, v: document.querySelector('[data-golpe-veredicto]').textContent, cartel: !document.querySelector('[data-golpe-cartel]').hidden, chip: document.querySelector('[data-golpe-lista] li')?.textContent }));
    await page.mouse.up(); await espera(300);
    ok(motor, ancho, 'No soltar en 100 rompe la máquina (ERROR, cartel, ROTA en el historial)', rota.n === 'ERROR' && /Rompiste/.test(rota.v) && rota.cartel && rota.chip === 'ROTA', JSON.stringify(rota));
    await page.mouse.down(); await espera(80); await page.mouse.up(); await espera(300);
    const arreglada = await page.evaluate(() => ({ rota: document.querySelector('[data-golpe]').classList.contains('rota'), n: document.querySelector('[data-golpe-numero]').textContent, grietas: document.querySelectorAll('[data-golpe-grietas] path').length }));
    ok(motor, ancho, 'Un toque arregla la máquina', !arreglada.rota && arreglada.n === '0' && arreglada.grietas === 0, JSON.stringify(arreglada));
  }

  /* ---------- Generales ---------- */
  const anchoPagina = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  ok(motor, ancho, 'Sin scroll horizontal', anchoPagina.sw <= anchoPagina.cw, JSON.stringify(anchoPagina));
  ok(motor, ancho, 'Sin errores de JavaScript', errores.length === 0, errores.slice(0, 3).join(' | '));
  await browser.close();
}

for (const m of motores) for (const a of anchos) {
  try { await probar(m, a); } catch (e) { ok(m, a, 'La prueba terminó sin excepciones', false, e.message.split('\n')[0]); }
}
const fallas = resultados.filter((r) => !r.paso);
console.log(`\n${resultados.length - fallas.length}/${resultados.length} pruebas OK`);
process.exit(fallas.length ? 1 : 0);
