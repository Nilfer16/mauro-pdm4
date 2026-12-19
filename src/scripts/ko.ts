import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * «Los 45 segundos»: el reloj del round corre de 0:00 a 0:45 atado al scroll, con la sección fija (pin).
 * El tramo fijo dura ~0,9 pantallas; con el contenido de abajo, la sección entera ocupa ~1,5 pantallas de scroll.
 * Los momentos se reparten en el recorrido (sin segundos: no están confirmados). En 0:45 cae el «K.O.» con
 * flash y sacudón; después aparece el remate. Con movimiento reducido no corre nada: queda el estado final del HTML.
 * También maneja la fachada del clip: el video se incrusta recién al tocar.
 */
const SEGUNDOS = 45;
const FIN_RELOJ = 0.7;      // el reloj llega a 0:45 al 70 % del tramo fijo
const REMATE = 0.82;        // el remate aparece al 82 %
const MOMENTOS = [0.02, 0.2, 0.38, 0.54, 0.66]; // en qué parte del reloj aparece cada momento

export function initKo(reduceMotion: boolean): void {
  iniciarClip();
  const seccion = document.querySelector<HTMLElement>('[data-ko]');
  const pin = seccion?.querySelector<HTMLElement>('[data-ko-pin]');
  const reloj = seccion?.querySelector<HTMLElement>('[data-ko-reloj]');
  const barra = seccion?.querySelector<HTMLElement>('[data-ko-barra]');
  const sello = seccion?.querySelector<HTMLElement>('[data-ko-sello]');
  const flash = seccion?.querySelector<HTMLElement>('[data-ko-flash]');
  const momentos = seccion ? [...seccion.querySelectorAll<HTMLElement>('[data-momento]')] : [];
  if (reduceMotion || !seccion || !pin || !reloj || !barra || !sello || !flash) return;

  seccion.classList.add('ko--anim');
  gsap.set(sello, { translate: 'none', x: 0, y: 0, xPercent: -50, yPercent: -50 }); // GSAP maneja el centrado (si no, lo pasa a px)
  let ko = false;
  let ultimo = -1;

  const pintar = (p: number): void => {
    const t = Math.min(1, p / FIN_RELOJ);
    const s = Math.round(t * SEGUNDOS);
    if (s !== ultimo) {
      ultimo = s;
      reloj.textContent = `0:${String(s).padStart(2, '0')}`;
    }
    barra.style.transform = `scaleX(${t})`;
    momentos.forEach((m, i) => m.classList.toggle('visible', t >= (MOMENTOS[i] ?? 1)));
    seccion.classList.toggle('ko--final', p >= REMATE);
    if (t >= 1 && !ko) {
      ko = true;
      gsap.timeline()
        .fromTo(flash, { opacity: 0.9 }, { opacity: 0, duration: 0.6, ease: 'power2.out' }, 0)
        .fromTo(sello, { opacity: 0, scale: 3.4, rotation: -30 }, { opacity: 1, scale: 1, rotation: -12, duration: 0.3, ease: 'power4.in' }, 0)
        .fromTo(pin, { x: 0, y: 0 }, { x: 14, y: -6, duration: 0.04, repeat: 11, yoyo: true, ease: 'none', clearProps: 'x,y' }, 0.28);
      if (navigator.userActivation?.hasBeenActive) try { navigator.vibrate?.([80, 40, 160]); } catch { /* sin vibración */ }
    } else if (t < 0.97 && ko) {
      ko = false;
      gsap.killTweensOf(sello);
      gsap.set(sello, { opacity: 0 });
    }
  };

  pintar(0);
  ScrollTrigger.create({
    trigger: pin, start: 'top top', end: () => `+=${window.innerHeight * 0.9}`, pin: true, scrub: true,
    onUpdate: (st) => pintar(st.progress),
    onLeave: () => pintar(1),
  });
}

/** Clip del KO: imagen fija que carga el video incrustado recién al tocar (o abre la plataforma en otra pestaña). */
function iniciarClip(): void {
  const boton = document.querySelector<HTMLButtonElement>('[data-clip-url]');
  if (!boton) return;
  boton.addEventListener('click', () => {
    const embed = boton.dataset.clipEmbed;
    const url = boton.dataset.clipUrl ?? '';
    if (!embed) { window.open(url, '_blank', 'noopener'); return; }
    const iframe = document.createElement('iframe');
    iframe.src = embed;
    iframe.title = 'Clip del KO';
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.allowFullscreen = true;
    boton.replaceWith(iframe);
  });
}
