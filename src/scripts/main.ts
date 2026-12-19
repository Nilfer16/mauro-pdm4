import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initRevelar } from './revelar';
import { initNav } from './nav';
import { initContadores } from './contadores';
import { correrIntro } from './intro';
import { initParallax } from './parallax';
import { arrancarEstadio, hay3D } from './estadio';
import { initKo } from './ko';
import { initSeguiBajando } from './seguiBajando';
import { initTriweb } from './triweb';
import { initGolpe } from './golpe';
import type { Escena } from './estadio/escena';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const con3D = hay3D(reduceMotion);
const $ = <T extends Element = HTMLElement>(s: string): T | null => document.querySelector<T>(s);

gsap.registerPlugin(ScrollTrigger);
// En iPhone la barra de Safari cambia el alto de la ventana al scrollear: que eso no recalcule los tramos fijos (pin).
ScrollTrigger.config({ ignoreMobileResize: true });

/* ---------- Hero ---------- */
function animarHero(): void {
  // La pregunta aparece limpia y se lee ~1 s; después la cruza un trazo fino (línea por línea); recién ahí cae el nombre.
  const tl = gsap.timeline({ paused: true, delay: 0.1 })
    .fromTo('[data-pregunta]', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' })
    .fromTo('.hero__tachon', { scaleX: 0 }, { scaleX: 1, duration: 0.3, stagger: 0.2, ease: 'power2.inOut' }, '+=1')
    .fromTo('[data-nombre]', { opacity: 0, scale: 1.45, y: -24 }, { opacity: 1, scale: 1, y: 0, duration: 0.5, ease: 'back.out(2.4)', transformOrigin: 'left center' }, '+=0.1')
    .fromTo('[data-hero-escena]', { x: 0 }, { x: -7, duration: 0.05, repeat: 5, yoyo: true, ease: 'none', clearProps: 'x' }, '-=0.25')
    // Aparece la línea del resultado y cae la etiqueta «GANADOR», con sacudón.
    .fromTo('[data-bajada]', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' }, '+=0.2')
    .fromTo('[data-sello]', { opacity: 0, scale: 3.2, rotation: -16 }, { opacity: 1, scale: 1, rotation: -3, duration: 0.3, ease: 'power4.in' }, '+=0.05')
    .fromTo('[data-hero-escena]', { x: 0, y: 0 }, { x: 9, y: -4, duration: 0.045, repeat: 7, yoyo: true, ease: 'none', clearProps: 'x,y' });
  correrIntro().then(() => tl.play());

  // Marquesina: se desliza sola, en sentidos opuestos.
  gsap.to('[data-marquesina]', { xPercent: -25, ease: 'none', duration: 40, repeat: -1 });
  gsap.fromTo('[data-marquesina-b]', { xPercent: -25 }, { xPercent: 0, ease: 'none', duration: 46, repeat: -1 });

  // Salida: la cámara «atraviesa» la figura (zoom) y la pantalla se va a negro hacia el estadio.
  gsap.timeline({ scrollTrigger: { trigger: '[data-hero]', start: 'top top', end: 'bottom top', scrub: true } })
    .to('.hero__capa-figura', { scale: 1.9, yPercent: -8, ease: 'power1.in', transformOrigin: '50% 30%' }, 0)
    .to('.hero__marquesina', { yPercent: 50, ease: 'none' }, 0)
    .to('.hero__texto', { yPercent: -30, opacity: 0, ease: 'power1.in' }, 0)
    .to('[data-hero-telon]', { opacity: 1, ease: 'power2.in' }, 0.35);
}

/* ---------- La entrada al estadio (3D) ---------- */
function animarEstadio(): void {
  const seccion = $('[data-estadio]');
  const canvas = $<HTMLCanvasElement>('[data-estadio-lienzo]');
  if (!seccion || !canvas) return;
  const textos = gsap.utils.toArray<HTMLElement>('[data-texto-estadio]');

  if (!con3D) {
    seccion.classList.add('sin-3d');
    if (!reduceMotion) {
      // Sin WebGL: la foto del estadio con un parallax suave.
      gsap.fromTo('[data-estadio-respaldo]', { yPercent: -6, scale: 1.12 }, { yPercent: 6, scale: 1.12, ease: 'none',
        scrollTrigger: { trigger: seccion, start: 'top bottom', end: 'bottom top', scrub: true } });
    }
    return;
  }

  let escena: Escena | null = null;
  let progreso = 0;
  arrancarEstadio({ seccion, canvas, modo: 'entrada', lista: (e) => { escena = e; e.setProgreso(progreso); e.setVictoria(enVictoria); } });

  // La sección queda fija mientras la cámara baja; los tres textos aparecen de a uno.
  // La cámara llega al ring al 82 % del recorrido; desde el 88 %, la victoria (flash, «GANADOR», cinturón, confeti).
  const LLEGADA = 0.82;
  const VICTORIA = 0.88;
  let enVictoria = false;
  const ganador = $('[data-estadio-ganador]');
  // «GANADOR» aparece solo con la foto del cinturón (victoria). Si el 3D falla al cargar, se ve siempre.
  if (ganador) gsap.set(ganador, { opacity: 0 });
  new MutationObserver(() => { if (seccion.classList.contains('sin-3d-error') && ganador) gsap.set(ganador, { opacity: 1 }); })
    .observe(seccion, { attributes: true, attributeFilter: ['class'] });
  const ponerVictoria = (activa: boolean): void => {
    if (activa === enVictoria) return;
    enVictoria = activa;
    escena?.setVictoria(activa);
    seccion.classList.toggle('victoria', activa);
    if (!activa) {
      // Si vuelve para atrás, «GANADOR» se va hasta la próxima victoria.
      gsap.killTweensOf(ganador);
      gsap.set(ganador, { opacity: 0 });
      return;
    }
    gsap.timeline()
      .fromTo('[data-estadio-flash]', { opacity: 0.95 }, { opacity: 0, duration: 0.7, ease: 'power2.out' }, 0)
      .fromTo('.estadio__marco', { x: 0, y: 0 }, { x: 10, y: -6, duration: 0.04, repeat: 9, yoyo: true, ease: 'none', clearProps: 'x,y' }, 0)
      .fromTo(ganador, { opacity: 0, scale: 2.8, rotation: -20 }, { opacity: 1, scale: 1, rotation: -6, duration: 0.32, ease: 'power4.in' }, 0.05);
  };
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: seccion, start: 'top top', end: () => `+=${window.innerHeight * 3.2}`, pin: true, scrub: 0.5,
      onUpdate: (st) => {
        progreso = Math.min(1, st.progress / LLEGADA);
        escena?.setProgreso(progreso);
        if (st.progress >= VICTORIA) ponerVictoria(true);
        else if (st.progress < VICTORIA - 0.04) ponerVictoria(false);
      },
    },
  });
  textos.forEach((t, i) => {
    const desde = i * 0.34;
    tl.fromTo(t, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.1, ease: 'power2.out' }, desde)
      .to(t, { opacity: i === textos.length - 1 ? 1 : 0, y: i === textos.length - 1 ? 0 : -30, duration: 0.08 }, desde + 0.22);
  });
  tl.to({}, { duration: 0.4 }); // llegada al ring y victoria con Mauro en cuadro
}

/* ---------- Los rounds: fila que corre de costado; cada venda se desenrolla en 3D ---------- */
function animarRounds(): void {
  const seccion = $('[data-rounds]');
  const lista = $('[data-rounds-lista]');
  if (!seccion || !lista) return;
  const items = gsap.utils.toArray<HTMLElement>('[data-round]');
  const dedos = gsap.utils.toArray<HTMLElement>('[data-dedo]');
  const distancia = (): number => Math.max(0, lista.scrollWidth - document.documentElement.clientWidth);
  const mover = gsap.to(lista, {
    x: () => -distancia(), ease: 'none',
    scrollTrigger: {
      trigger: seccion, start: 'top top', end: () => `+=${distancia()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true,
      onUpdate: (st) => {
        const i = Math.min(items.length - 1, Math.floor(st.progress * items.length));
        dedos.forEach((d, j) => d.classList.toggle('activo', j === i));
      },
    },
  });
  items.forEach((item) => {
    gsap.fromTo(item, { rotateY: -75, clipPath: 'inset(0 100% 0 0)', opacity: 0.2 }, {
      rotateY: 0, clipPath: 'inset(0 0% 0 0)', opacity: 1, ease: 'power2.out',
      scrollTrigger: { trigger: item, containerAnimation: mover, start: 'left 100%', end: 'left 50%', scrub: true },
    });
  });
}

/* ---------- Sus números: suben desde abajo de a uno; la foto se destapa ---------- */
function animarNumeros(): void {
  if (!$('[data-numeros]')) return;
  gsap.from('[data-numero]', { yPercent: 60, opacity: 0, stagger: 0.09, duration: 0.7, ease: 'power3.out',
    scrollTrigger: { trigger: '[data-numeros]', start: 'top 65%' } });
  gsap.fromTo('[data-numeros-foto]', { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.1, ease: 'power3.inOut',
    scrollTrigger: { trigger: '[data-numeros-foto]', start: 'top 80%' } });
}

/* ---------- Momo tiene miedo: las citas se escriben de izquierda a derecha; la venda se pega de golpe ---------- */
function animarMiedo(): void {
  if (!$('[data-miedo]')) return;
  gsap.utils.toArray<HTMLElement>('[data-paso]').forEach((p) => {
    gsap.fromTo(p, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', ease: 'none',
      scrollTrigger: { trigger: p, start: 'top 88%', end: 'top 55%', scrub: 0.4 } });
  });
  gsap.fromTo('[data-miedo-foto]', { yPercent: 8 }, { yPercent: -8, ease: 'none',
    scrollTrigger: { trigger: '[data-miedo-foto]', start: 'top bottom', end: 'bottom top', scrub: true } });
  const venda = $('[data-miedo-venda]');
  if (venda) {
    gsap.timeline({ scrollTrigger: { trigger: venda, start: 'top 78%', toggleActions: 'play none none reverse' } })
      .fromTo(venda, { scale: 1.6, rotate: -12, opacity: 0 }, { scale: 1, rotate: -3, opacity: 1, duration: 0.42, ease: 'power4.in' })
      .fromTo('[data-miedo]', { x: 0 }, { x: 10, duration: 0.04, repeat: 5, yoyo: true, ease: 'none', clearProps: 'x' });
  }
}

/* ---------- Cara a cara: cada esquina entra desde su lado y el VS cae con un golpe ---------- */
function animarCara(): void {
  if (!$('[data-cara]')) return;
  // Entran apenas asoma la pantalla partida (antes quedaba vacío debajo del título hasta el 72 % de la pantalla).
  gsap.timeline({ scrollTrigger: { trigger: '.cara__ring', start: 'top 95%' } })
    .from('[data-esquina="roja"]', { xPercent: -60, opacity: 0, duration: 0.6, ease: 'power4.out' }, 0)
    .from('[data-esquina="azul"]', { xPercent: 60, opacity: 0, duration: 0.6, ease: 'power4.out' }, 0)
    .from('[data-vs]', { scale: 3, opacity: 0, duration: 0.35, ease: 'power4.in' }, 0.45)
    .fromTo('.cara__ring', { x: 0 }, { x: 8, duration: 0.04, repeat: 5, yoyo: true, ease: 'none', clearProps: 'x' }, 0.8);
  // Al seguir bajando: cae el sello «K.O. 0:45» sobre Momo y se prende el lado de Mauro.
  const cara = $('[data-cara]');
  const ko = $('[data-cara-ko]');
  if (!cara || !ko) return;
  cara.classList.add('antes');
  gsap.set(ko, { translate: 'none', x: 0, y: 0, xPercent: -50, yPercent: -50 }); // GSAP maneja el centrado (si no, lo pasa a px)
  const golpe = gsap.timeline({ paused: true })
    .add(() => cara.classList.remove('antes'), 0)
    .fromTo(ko, { opacity: 0, scale: 3, rotation: -34 }, { opacity: 1, scale: 1, rotation: -14, duration: 0.3, ease: 'power4.in' }, 0)
    .fromTo('.cara__ring', { x: 0, y: 0 }, { x: 12, y: -5, duration: 0.04, repeat: 9, yoyo: true, ease: 'none', clearProps: 'x,y' }, 0.3);
  ScrollTrigger.create({
    trigger: '[data-cara-ring]', start: 'center 62%',
    onEnter: () => golpe.restart(true, false),
    onLeaveBack: () => { golpe.pause(0); cara.classList.add('antes'); gsap.set(ko, { opacity: 0 }); },
  });
}

/* ---------- Seguilo: los nombres de las redes entran deslizándose ---------- */
function animarSeguilo(): void {
  if (!$('[data-seguilo]')) return;
  gsap.from('[data-red]', { xPercent: 12, opacity: 0, stagger: 0.1, duration: 0.6, ease: 'power3.out',
    scrollTrigger: { trigger: '.seguilo__redes', start: 'top 80%' } });
}

/* ---------- Arranque ---------- */
initNav();
initRevelar({ reduceMotion, finePointer });
initContadores(reduceMotion);
initTriweb();
initGolpe(reduceMotion);

if (reduceMotion) {
  document.documentElement.classList.remove('anim');
  void correrIntro();
  animarEstadio();
  initKo(true);
} else {
  document.documentElement.classList.add('anim-listo');
  const lenis = new Lenis({ lerp: 0.11 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  // Lenis se frena mientras el menú está abierto o mientras se pinta con el dedo sobre Mauro.
  document.addEventListener('menu:cambio', (e) => { if ((e as CustomEvent<boolean>).detail) lenis.stop(); else lenis.start(); });
  document.addEventListener('pincel:inicio', () => lenis.stop());
  document.addEventListener('pincel:fin', () => lenis.start());
  (window as Window & { __lenis?: Lenis }).__lenis = lenis; // lo usa el menú para ir a cada capítulo

  initParallax();
  animarHero();
  animarEstadio();
  animarRounds();
  animarNumeros();
  animarMiedo();
  animarCara();
  // El reloj de los 45 s se arma después de los tramos fijos de arriba (estadio, rounds) para que sus posiciones
  // ya cuenten ese espacio; sort() ordena todo por posición en la página por las dudas.
  initKo(false);
  animarSeguilo();
  initSeguiBajando();
  ScrollTrigger.sort();
  document.documentElement.classList.remove('anim');
  // Las imágenes lazy cambian alturas: recalcular los tramos fijos cuando termina de cargar todo.
  window.addEventListener('load', () => ScrollTrigger.refresh());
}
