import { gsap } from 'gsap';

/**
 * «Cargá el golpe» con reto: clavarlo en 99.
 * - Mantener apretado (mouse, dedo, barra espaciadora o Enter) carga el medidor y el número sube EN VIVO.
 *   La carga se frena al acercarse al final (curva 1 − (1 − t)^1,6 en 2 s): el 99 dura ~70 ms; parejo duraría 16 ms.
 * - Al soltar: zoom, líneas de velocidad, sacudón, flash rojo, vibración (Android) y el veredicto:
 *   99 = «¡Clavado!», 100 = «Te pasaste», menos = «Te faltaron N».
 * - Si llega a 100 y NO soltás: sobrecarga (tiembla, se pone roja, «¡Se recalienta!») y a los 1,3 s la máquina se rompe:
 *   la pantalla se raja desde el medidor, chispas, humo, el número queda en «ERROR», cae un cartel de «Fuera de servicio»
 *   y «Guardá algo para el 18/12». El botón pasa a «Arreglar la máquina».
 * - Historial de los últimos golpes (más reciente primero), mejor golpe y clavados; se guarda en el teléfono.
 * Con movimiento reducido no hay efectos: solo números, textos y el cartel.
 */
const DURACION = 2000;     // ms hasta llegar a 100
const CURVA = 1.6;         // cuanto más alto, más lento al final
const SOBRECARGA = 1300;   // ms apretando en 100 hasta que se rompe
const OBJETIVO = 99;
const ROTA = 101;          // así queda en el historial una máquina rota
const MAX_HISTORIAL = 12;
const CLAVE = 'mauro-golpes-v1';

/** Potencia (0–100, con decimales) para un tiempo apretado. */
export const potenciaPara = (ms: number): number => {
  const t = Math.min(1, Math.max(0, ms / DURACION));
  return 100 * (1 - Math.pow(1 - t, CURVA));
};

const azar = (a: number, b: number): number => a + Math.random() * (b - a);

/** Grietas de vidrio roto desde (cx, cy): rayos quebrados con ramas y dos anillos irregulares. */
function grietas(svg: SVGSVGElement, cx: number, cy: number, w: number, h: number): SVGPathElement[] {
  const ns = 'http://www.w3.org/2000/svg';
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const caminos: string[] = [];
  const largo = Math.max(w, h) * 0.75;
  const rayos = 12;
  for (let i = 0; i < rayos; i++) {
    let a = (i / rayos) * Math.PI * 2 + azar(-0.2, 0.2);
    let x = cx, y = cy;
    const total = largo * azar(0.45, 1);
    const pasos = 7;
    let d = `M${cx.toFixed(1)} ${cy.toFixed(1)}`;
    for (let p = 0; p < pasos; p++) {
      a += azar(-0.35, 0.35);
      x += Math.cos(a) * (total / pasos);
      y += Math.sin(a) * (total / pasos);
      d += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
      if (p >= 1 && p <= 3 && Math.random() < 0.45) {
        let ba = a + (Math.random() < 0.5 ? -1 : 1) * azar(0.5, 1), bx = x, by = y;
        let rama = `M${x.toFixed(1)} ${y.toFixed(1)}`;
        for (let q = 0; q < 3; q++) { ba += azar(-0.3, 0.3); bx += Math.cos(ba) * total / 12; by += Math.sin(ba) * total / 12; rama += ` L${bx.toFixed(1)} ${by.toFixed(1)}`; }
        caminos.push(rama);
      }
    }
    caminos.unshift(d);
  }
  for (const r of [26, 64]) {
    let d = '';
    for (let k = 0; k <= 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      const rr = r * azar(0.8, 1.2);
      d += `${k ? ' L' : 'M'}${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`;
    }
    caminos.push(d);
  }
  svg.replaceChildren();
  return caminos.map((d, i) => {
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', d);
    p.setAttribute('stroke-width', i < rayos ? '2' : '1.2');
    svg.appendChild(p);
    return p;
  });
}

export function initGolpe(reduceMotion: boolean): void {
  const raiz = document.querySelector<HTMLElement>('[data-golpe]');
  const q = <T extends Element = HTMLElement>(s: string): T | null => raiz?.querySelector<T>(s) ?? null;
  const boton = q<HTMLButtonElement>('[data-golpe-boton]');
  const barra = q('[data-golpe-barra]');
  const medidor = q('[data-golpe-medidor]');
  const numero = q('[data-golpe-numero]');
  const texto = q('[data-golpe-texto]');
  const veredicto = q('[data-golpe-veredicto]');
  const extra = q('[data-golpe-extra]');
  const cartel = q('[data-golpe-cartel]');
  const escena = q('[data-golpe-escena]');
  const lineas = q<SVGElement>('[data-golpe-lineas]');
  const flash = q('[data-golpe-flash]');
  const svgGrietas = q<SVGSVGElement>('[data-golpe-grietas]');
  const chispas = q('[data-golpe-chispas]');
  const historial = q('[data-golpe-historial]');
  const lista = q('[data-golpe-lista]');
  const resumen = q('[data-golpe-resumen]');
  const borrar = q<HTMLButtonElement>('[data-golpe-borrar]');
  if (!raiz || !boton || !barra || !medidor || !numero || !texto || !veredicto || !extra || !cartel || !escena || !lineas || !flash
    || !svgGrietas || !chispas || !historial || !lista || !resumen || !borrar) return;
  const foto = escena.querySelector<HTMLElement>('img');

  /* ---------- Historial (localStorage, con try: en modo privado puede fallar) ---------- */
  let golpes: number[] = [];
  try { golpes = (JSON.parse(localStorage.getItem(CLAVE) ?? '[]') as unknown[]).filter((n): n is number => typeof n === 'number').slice(0, MAX_HISTORIAL); } catch { golpes = []; }
  let clavadosTotal = 0;
  try { clavadosTotal = Number(localStorage.getItem(CLAVE + '-clavados') ?? 0) || 0; } catch { /* sin memoria */ }

  const pintarHistorial = (): void => {
    historial.hidden = golpes.length === 0;
    lista.replaceChildren(...golpes.map((n) => {
      const li = document.createElement('li');
      li.textContent = n >= ROTA ? 'ROTA' : String(n);
      if (n === OBJETIVO) li.className = 'clavado';
      else if (n >= ROTA) li.className = 'rota';
      else if (n >= 100) li.className = 'pasado';
      else if (n >= 96) li.className = 'cerca';
      li.setAttribute('aria-label', n === OBJETIVO ? `${n}, clavado` : n >= ROTA ? 'máquina rota' : n >= 100 ? `${n}, te pasaste` : String(n));
      return li;
    }));
    const validos = golpes.filter((n) => n <= OBJETIVO);
    const mejor = validos.length ? Math.max(...validos) : null;
    const partes = [];
    if (mejor !== null) partes.push(`mejor: ${mejor}`);
    if (clavadosTotal > 0) partes.push(`clavados: ${clavadosTotal}`);
    resumen.textContent = partes.length ? `· ${partes.join(' · ')}` : '';
  };
  const guardar = (): void => {
    try { localStorage.setItem(CLAVE, JSON.stringify(golpes)); localStorage.setItem(CLAVE + '-clavados', String(clavadosTotal)); } catch { /* sin memoria */ }
  };
  const anotar = (n: number): void => { golpes = [n, ...golpes].slice(0, MAX_HISTORIAL); guardar(); pintarHistorial(); };

  /* ---------- Estado ---------- */
  let inicio = 0;
  let cargando = false;
  let rota = false;
  let raf = 0;
  let vibra: gsap.core.Tween | null = null;
  let efectosRotura: gsap.core.Timeline | null = null;
  const transcurrido = (): number => performance.now() - inicio;
  const nivel = (): number => potenciaPara(transcurrido());
  /** 0–1 dentro de la sobrecarga (después de llegar a 100). */
  const recalentado = (): number => Math.min(1, Math.max(0, (transcurrido() - DURACION) / SOBRECARGA));

  const limpiarResultado = (): void => {
    veredicto.textContent = '';
    veredicto.classList.remove('clavado');
    extra.textContent = '';
  };

  /** Deja la máquina como nueva (después de romperla). */
  const reparar = (): void => {
    rota = false;
    efectosRotura?.kill();
    efectosRotura = null;
    gsap.killTweensOf([medidor, cartel, foto, flash]);
    raiz.classList.remove('rota');
    svgGrietas.replaceChildren();
    chispas.replaceChildren();
    cartel.hidden = true;
    gsap.set([medidor, cartel], { clearProps: 'all' });
    if (foto) gsap.set(foto, { clearProps: 'filter,rotation,scale,x,y' });
    gsap.set(flash, { opacity: 0, clearProps: 'backgroundColor' });
    barra.style.transform = 'scaleX(0)';
    numero.textContent = '0';
    limpiarResultado();
    texto.textContent = 'Mantené apretado';
  };

  borrar.addEventListener('click', () => {
    golpes = []; clavadosTotal = 0; guardar(); pintarHistorial();
    if (rota) reparar();
    limpiarResultado(); numero.textContent = '0';
  });
  pintarHistorial();

  /* ---------- La máquina se rompe ---------- */
  const romper = (): void => {
    cargando = false;
    rota = true;
    cancelAnimationFrame(raf);
    vibra?.kill();
    vibra = null;
    raiz.classList.remove('sobrecarga');
    raiz.classList.add('rota');
    boton.classList.remove('cargando');
    texto.textContent = 'Arreglar la máquina';
    numero.textContent = 'ERROR';
    veredicto.textContent = '¡Rompiste la máquina!';
    veredicto.classList.add('clavado');
    extra.textContent = 'Guardá algo para el 18/12.';
    cartel.hidden = false;
    anotar(ROTA);
    try { navigator.vibrate?.([220, 60, 120, 40, 400]); } catch { /* sin vibración */ }
    if (reduceMotion) { barra.style.transform = 'scaleX(0)'; return; }

    // Punto de impacto: el final del medidor, donde reventó.
    const sec = raiz.getBoundingClientRect();
    const m = medidor.getBoundingClientRect();
    const cx = m.left - sec.left + m.width * 0.97;
    const cy = m.top - sec.top + m.height / 2;
    const trazos = grietas(svgGrietas, cx, cy, sec.width, sec.height);
    trazos.forEach((p) => { const l = p.getTotalLength(); p.style.strokeDasharray = `${l}`; p.style.strokeDashoffset = `${l}`; });

    // Chispas y humo
    const nuevas: HTMLElement[] = [];
    for (let i = 0; i < 34; i++) {
      const s = document.createElement('span');
      s.className = 'chispa';
      s.style.left = `${cx}px`; s.style.top = `${cy}px`;
      nuevas.push(s);
    }
    const humos: HTMLElement[] = [];
    for (let i = 0; i < 7; i++) {
      const s = document.createElement('span');
      s.className = 'humo';
      s.style.left = `${cx + azar(-20, 10)}px`; s.style.top = `${cy}px`;
      humos.push(s);
    }
    chispas.replaceChildren(...nuevas, ...humos);

    const tl = gsap.timeline();
    efectosRotura = tl;
    // PUM: flash blanco que vira a rojo, todo se sacude fuerte.
    tl.set(flash, { backgroundColor: '#fff', opacity: 1 }, 0)
      .to(flash, { backgroundColor: '#ff2b3a', duration: 0.12, ease: 'none' }, 0.04)
      .to(flash, { opacity: 0, duration: 0.9, ease: 'power2.out' }, 0.16)
      .fromTo(raiz, { x: 0, y: 0 }, { x: 22, y: -10, duration: 0.035, repeat: 15, yoyo: true, ease: 'none', clearProps: 'x,y' }, 0)
      .fromTo(lineas, { opacity: 0, scale: 1.6 }, { opacity: 0.95, scale: 1, duration: 0.1, ease: 'power2.out' }, 0)
      .to(lineas, { opacity: 0, duration: 0.6, ease: 'power2.in' }, 0.2);
    if (foto) {
      tl.set(foto, { x: 0, y: 0 }, 0)
        .fromTo(foto, { scale: 1 }, { scale: 1.5, duration: 0.12, ease: 'power4.out' }, 0)
        .to(foto, { scale: 1.06, rotation: 1.5, duration: 0.9, ease: 'elastic.out(1, 0.4)' }, 0.12)
        // Se corta la luz: parpadea y queda apagada.
        .to(foto, { filter: 'brightness(0.25)', duration: 0.05, repeat: 5, yoyo: true, ease: 'none' }, 0.4)
        .to(foto, { filter: 'brightness(0.45) saturate(0.6)', duration: 0.3 }, 0.75);
    }
    // La pantalla se raja.
    tl.to(trazos, { strokeDashoffset: 0, duration: 0.22, ease: 'power2.out', stagger: 0.012 }, 0.02);
    // Chispas para todos lados, con caída.
    nuevas.forEach((s) => {
      const a = azar(0, Math.PI * 2);
      const dist = azar(60, 260);
      tl.fromTo(s, { x: 0, y: 0, opacity: 1, scale: azar(0.6, 1.6) },
        { x: Math.cos(a) * dist, y: Math.sin(a) * dist + azar(80, 200), opacity: 0, duration: azar(0.6, 1.2), ease: 'power2.out' }, azar(0, 0.08));
    });
    // Humo que sube del medidor.
    tl.fromTo(humos, { y: 0, scale: 0.6, opacity: 0 },
      { keyframes: [{ opacity: 0.8, duration: 0.3 }, { opacity: 0, duration: 2 }], y: -200, x: () => azar(-40, 40), scale: 3.2, duration: 2.3, ease: 'power1.out', stagger: 0.22 }, 0.15);
    // El medidor se tuerce y la barra parpadea hasta apagarse.
    tl.to(medidor, { rotation: 6, y: 8, transformOrigin: '10% 50%', duration: 0.5, ease: 'bounce.out' }, 0.05)
      .to(barra, { keyframes: [{ scaleX: 0.2 }, { scaleX: 0.9 }, { scaleX: 0.4 }, { scaleX: 1 }, { scaleX: 0 }], duration: 0.6, ease: 'none' }, 0.1);
    // El número se vuelve loco antes de quedar en ERROR.
    ['100', '888', '1O0', '???', 'E8R0R', 'ERROR'].forEach((t, i) => tl.call(() => { numero.textContent = t; }, [], 0.05 + i * 0.07));
    tl.fromTo(veredicto, { scale: 1.8, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.4, ease: 'back.out(2.5)', transformOrigin: 'left center' }, 0.1)
      .fromTo(extra, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.35 }, 0.6)
      // Cae el cartel de «Fuera de servicio».
      .fromTo(cartel, { y: -140, rotation: -40, opacity: 0 }, { y: 0, rotation: 0, opacity: 1, duration: 0.7, ease: 'bounce.out' }, 0.8);
  };

  /* ---------- Carga ---------- */
  const paso = (): void => {
    if (!cargando) return;
    const v = nivel();
    barra.style.transform = `scaleX(${v / 100})`;
    numero.textContent = String(Math.round(v)); // en vivo: para poder apuntar al 99
    const r = recalentado();
    if (r > 0) {
      if (!raiz.classList.contains('sobrecarga')) { raiz.classList.add('sobrecarga'); texto.textContent = '¡Se recalienta!'; }
      if (!reduceMotion) flash.style.opacity = String(r * 0.35 * Math.random());
      if (r >= 1) { flash.style.opacity = '0'; romper(); return; }
    }
    raf = requestAnimationFrame(paso);
  };

  const empezar = (): void => {
    if (cargando) return;
    if (rota) { reparar(); return; } // primer toque después de romperla: la arregla
    cargando = true;
    inicio = performance.now();
    boton.classList.add('cargando');
    texto.textContent = 'Cargando…';
    limpiarResultado();
    if (!reduceMotion && foto) {
      const f = (): number => nivel() / 100 * (1 + 2.5 * recalentado());
      vibra = gsap.to(foto, { x: () => gsap.utils.random(-6, 6) * f(), y: () => gsap.utils.random(-4, 4) * f(), duration: 0.04, repeat: -1, repeatRefresh: true, ease: 'none' });
    }
    raf = requestAnimationFrame(paso);
  };

  const soltar = (): void => {
    if (!cargando) return;
    cargando = false;
    cancelAnimationFrame(raf);
    raiz.classList.remove('sobrecarga');
    flash.style.opacity = '0';
    const potencia = Math.max(1, Math.round(nivel()));
    try { navigator.vibrate?.(potencia === OBJETIVO ? [60, 40, 60, 40, 120] : Math.round(30 + potencia * 1.2)); } catch { /* sin vibración */ }
    boton.classList.remove('cargando');
    texto.textContent = 'Otra vez';
    vibra?.kill();
    vibra = null;

    // Veredicto e historial
    const clavado = potencia === OBJETIVO;
    if (clavado) clavadosTotal++;
    veredicto.textContent = clavado ? '¡Clavado! 99 exacto' : potencia >= 100 ? 'Te pasaste' : `Te faltaron ${OBJETIVO - potencia}`;
    veredicto.classList.toggle('clavado', clavado);
    anotar(potencia);

    numero.textContent = String(potencia);
    if (reduceMotion) { barra.style.transform = 'scaleX(0)'; return; }
    const fuerza = potencia / 100;
    gsap.timeline()
      .set(foto, { x: 0, y: 0 })
      .fromTo(foto, { scale: 1 }, { scale: 1 + 0.35 * fuerza, duration: 0.12, ease: 'power4.out' }, 0)
      .to(foto, { scale: 1, duration: 0.7, ease: 'elastic.out(1, 0.45)' }, 0.12)
      .fromTo(lineas, { opacity: 0, scale: 1.4 }, { opacity: 0.25 + 0.6 * fuerza, scale: 1, duration: 0.1, ease: 'power2.out' }, 0)
      .to(lineas, { opacity: 0, duration: 0.45, ease: 'power2.in' }, 0.15)
      .fromTo(flash, { opacity: (clavado ? 1 : 0.85) * fuerza }, { opacity: 0, duration: clavado ? 0.9 : 0.5, ease: 'power2.out' }, 0)
      .fromTo(raiz, { x: 0 }, { x: 14 * fuerza, duration: 0.04, repeat: clavado ? 11 : 7, yoyo: true, ease: 'none', clearProps: 'x' }, 0)
      .to(barra, { scaleX: 0, duration: 0.6, ease: 'power2.inOut' }, 0.25)
      .fromTo(veredicto, { scale: clavado ? 1.6 : 1.2, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35, ease: 'back.out(2.5)', transformOrigin: 'left center' }, 0.05);
  };

  boton.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try { boton.setPointerCapture(e.pointerId); } catch { /* algunos punteros no se pueden capturar: sigue andando igual */ }
    empezar();
  });
  boton.addEventListener('pointerup', soltar);
  boton.addEventListener('pointercancel', soltar);
  boton.addEventListener('lostpointercapture', soltar);
  boton.addEventListener('contextmenu', (e) => e.preventDefault());
  boton.addEventListener('keydown', (e) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); empezar(); }
  });
  boton.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); soltar(); } });
  boton.addEventListener('blur', soltar);
}
