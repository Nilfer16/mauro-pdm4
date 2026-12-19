import { gsap } from 'gsap';

/**
 * «Cargá el golpe» con reto: clavarlo en 99.
 * - Mantener apretado (mouse, dedo, barra espaciadora o Enter) carga el medidor y el número sube EN VIVO.
 *   La carga se frena al acercarse al final (curva 1 − (1 − t)^1,6 en 2 s): el 99 dura ~70 ms; parejo duraría 16 ms.
 * - Al soltar: zoom, líneas de velocidad, sacudón, flash rojo, vibración (Android) y el veredicto:
 *   99 = «¡Clavado!», 100 = «Te pasaste», menos = «Te faltaron N».
 * - Si llega a 100 y NO soltás: sobrecarga (tiembla, se pone roja, «¡Se recalienta!») y a los 1,3 s, K.O.: flash, sacudón,
 *   la pantalla se raja como un vidrio desde el medidor, chispas, el número queda en «K.O.», «¡Cuidado, que lo noqueás al Momo!» y «Lo dormiste en 0:45».
 * - Easter egg: si seguís apretando 45 s seguidos, «Aguantaste más que Momo.».
 * - Historial de los últimos golpes (más reciente primero), mejor golpe y clavados; se guarda en el teléfono.
 * Con movimiento reducido no hay efectos: solo números, textos y el cartel.
 */
const DURACION = 2000;     // ms hasta llegar a 100
const CURVA = 1.6;         // cuanto más alto, más lento al final
const SOBRECARGA = 1300;   // ms apretando en 100 hasta el K.O.
const AGUANTE = 45000;     // ms apretando seguido para el easter egg (lo que duró Momo)
const OBJETIVO = 99;
const KO = 101;            // así queda en el historial un K.O.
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
  const escena = q('[data-golpe-escena]');
  const lineas = q<SVGElement>('[data-golpe-lineas]');
  const flash = q('[data-golpe-flash]');
  const svgGrietas = q<SVGSVGElement>('[data-golpe-grietas]');
  const chispas = q('[data-golpe-chispas]');
  const historial = q('[data-golpe-historial]');
  const lista = q('[data-golpe-lista]');
  const resumen = q('[data-golpe-resumen]');
  const borrar = q<HTMLButtonElement>('[data-golpe-borrar]');
  if (!raiz || !boton || !barra || !medidor || !numero || !texto || !veredicto || !extra || !escena || !lineas || !flash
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
      li.textContent = n >= KO ? 'K.O.' : String(n);
      if (n === OBJETIVO) li.className = 'clavado';
      else if (n >= KO) li.className = 'ko';
      else if (n >= 100) li.className = 'pasado';
      else if (n >= 96) li.className = 'cerca';
      li.setAttribute('aria-label', n === OBJETIVO ? `${n}, clavado` : n >= KO ? 'K.O.' : n >= 100 ? `${n}, te pasaste` : String(n));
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
  let ko = false;        // llegó al K.O. en esta carga
  let aguanto = false;   // ya salió el easter egg de los 45 s
  let raf = 0;
  let vibra: gsap.core.Tween | null = null;
  let efectosKo: gsap.core.Timeline | null = null;
  const transcurrido = (): number => performance.now() - inicio;
  const nivel = (): number => potenciaPara(transcurrido());
  /** 0–1 dentro de la sobrecarga (después de llegar a 100). */
  const recalentado = (): number => Math.min(1, Math.max(0, (transcurrido() - DURACION) / SOBRECARGA));

  const limpiarResultado = (): void => {
    veredicto.textContent = '';
    veredicto.classList.remove('clavado');
    extra.textContent = '';
  };

  /** Saca el K.O. de la carga anterior. */
  const limpiarKo = (): void => {
    ko = false;
    aguanto = false;
    efectosKo?.kill();
    efectosKo = null;
    gsap.killTweensOf([foto, flash, extra]);
    raiz.classList.remove('ko');
    svgGrietas.replaceChildren();
    chispas.replaceChildren();
    if (foto) gsap.set(foto, { clearProps: 'filter,rotation,scale,x,y' });
    gsap.set(flash, { opacity: 0, clearProps: 'backgroundColor' });
  };

  borrar.addEventListener('click', () => {
    golpes = []; clavadosTotal = 0; guardar(); pintarHistorial();
    limpiarKo();
    limpiarResultado(); numero.textContent = '0'; barra.style.transform = 'scaleX(0)';
  });
  pintarHistorial();

  /* ---------- K.O.: llegó a 100 y no soltó ---------- */
  const noquear = (): void => {
    ko = true;
    vibra?.kill();
    vibra = null;
    raiz.classList.remove('sobrecarga');
    raiz.classList.add('ko');
    texto.textContent = 'Soltá, ya está';
    numero.textContent = 'K.O.';
    veredicto.textContent = '¡Cuidado, que lo noqueás al Momo!';
    veredicto.classList.add('clavado');
    extra.textContent = 'Lo dormiste en 0:45';
    anotar(KO);
    try { navigator.vibrate?.([220, 60, 120, 40, 400]); } catch { /* sin vibración */ }
    if (reduceMotion) return;

    // Punto de impacto: el final del medidor.
    const sec = raiz.getBoundingClientRect();
    const m = medidor.getBoundingClientRect();
    const cx = m.left - sec.left + m.width * 0.97;
    const cy = m.top - sec.top + m.height / 2;
    const estrellas: HTMLElement[] = [];
    for (let i = 0; i < 34; i++) {
      const e = document.createElement('span');
      e.className = 'chispa';
      e.style.left = `${cx}px`; e.style.top = `${cy}px`;
      estrellas.push(e);
    }
    const trazos = grietas(svgGrietas, cx, cy, sec.width, sec.height);
    trazos.forEach((p) => { const l = p.getTotalLength(); p.style.strokeDasharray = `${l}`; p.style.strokeDashoffset = `${l}`; });
    chispas.replaceChildren(...estrellas);

    const tl = gsap.timeline();
    efectosKo = tl;
    // PUM: flash blanco que vira a rojo y todo se sacude fuerte.
    tl.set(flash, { backgroundColor: '#fff', opacity: 1 }, 0)
      .to(flash, { backgroundColor: '#ff2b3a', duration: 0.12, ease: 'none' }, 0.04)
      .to(flash, { opacity: 0, duration: 0.9, ease: 'power2.out' }, 0.16)
      .fromTo(raiz, { x: 0, y: 0 }, { x: 22, y: -10, duration: 0.035, repeat: 15, yoyo: true, ease: 'none', clearProps: 'x,y' }, 0)
      .fromTo(lineas, { opacity: 0, scale: 1.6 }, { opacity: 0.95, scale: 1, duration: 0.1, ease: 'power2.out' }, 0)
      .to(lineas, { opacity: 0, duration: 0.6, ease: 'power2.in' }, 0.2);
    if (foto) {
      tl.set(foto, { x: 0, y: 0 }, 0)
        .fromTo(foto, { scale: 1 }, { scale: 1.5, duration: 0.12, ease: 'power4.out' }, 0)
        .to(foto, { scale: 1.06, rotation: 1.5, duration: 0.9, ease: 'elastic.out(1, 0.4)' }, 0.12);
    }
    // La pantalla se raja.
    tl.to(trazos, { strokeDashoffset: 0, duration: 0.22, ease: 'power2.out', stagger: 0.012 }, 0.02);
    // Chispas para todos lados.
    estrellas.forEach((e) => {
      const a = azar(0, Math.PI * 2);
      const dist = azar(60, 260);
      tl.fromTo(e, { x: 0, y: 0, opacity: 1, scale: azar(0.6, 1.6) },
        { x: Math.cos(a) * dist, y: Math.sin(a) * dist + azar(80, 200), opacity: 0, duration: azar(0.6, 1.2), ease: 'power2.out' }, azar(0, 0.08));
    });
    tl.fromTo(numero, { scale: 2.6, rotation: -14, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 0.28, ease: 'power4.in', transformOrigin: 'left center', clearProps: 'transform' }, 0)
      .fromTo(veredicto, { scale: 1.8, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.4, ease: 'back.out(2.5)', transformOrigin: 'left center' }, 0.1)
      .fromTo(extra, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.35 }, 0.6)
      .to(barra, { keyframes: [{ scaleX: 0.3 }, { scaleX: 1 }], duration: 0.3, ease: 'none' }, 0.1);
  };

  /** Easter egg: 45 s seguidos apretando. */
  const aguantar = (): void => {
    aguanto = true;
    extra.textContent = 'Aguantaste más que Momo.';
    try { navigator.vibrate?.([60, 40, 60]); } catch { /* sin vibración */ }
    if (!reduceMotion) gsap.fromTo(extra, { scale: 1.5, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.4, ease: 'back.out(2.5)', transformOrigin: 'left center' });
  };

  /* ---------- Carga ---------- */
  const paso = (): void => {
    if (!cargando) return;
    if (ko) {
      // Ya noqueó: solo espera el easter egg.
      if (!aguanto && transcurrido() >= AGUANTE) aguantar();
      if (!aguanto) raf = requestAnimationFrame(paso);
      return;
    }
    const v = nivel();
    barra.style.transform = `scaleX(${v / 100})`;
    numero.textContent = String(Math.round(v)); // en vivo: para poder apuntar al 99
    const r = recalentado();
    if (r > 0) {
      if (!raiz.classList.contains('sobrecarga')) { raiz.classList.add('sobrecarga'); texto.textContent = '¡Se recalienta!'; }
      if (!reduceMotion) flash.style.opacity = String(r * 0.35 * Math.random());
      if (r >= 1) { flash.style.opacity = '0'; noquear(); }
    }
    raf = requestAnimationFrame(paso);
  };

  const empezar = (): void => {
    if (cargando) return;
    limpiarKo();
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
    boton.classList.remove('cargando');
    texto.textContent = 'Otra vez';
    vibra?.kill();
    vibra = null;
    if (ko) {
      // El K.O. queda en pantalla hasta el próximo golpe.
      if (reduceMotion) barra.style.transform = 'scaleX(0)';
      else gsap.to(barra, { scaleX: 0, duration: 0.6, ease: 'power2.inOut' });
      return;
    }
    const potencia = Math.max(1, Math.round(nivel()));
    try { navigator.vibrate?.(potencia === OBJETIVO ? [60, 40, 60, 40, 120] : Math.round(30 + potencia * 1.2)); } catch { /* sin vibración */ }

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
