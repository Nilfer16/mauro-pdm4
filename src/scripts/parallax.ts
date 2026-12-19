import { gsap } from 'gsap';

/**
 * Parallax 2.5D del hero: cada capa con data-prof se mueve a su profundidad.
 * - Escritorio: sigue al mouse.
 * - Celular: giroscopio. En iPhone (iOS 13+) hay que pedir permiso con un gesto: se pide al primer
 *   toque dentro del hero, una sola vez. En Android funciona sin pedir nada.
 * Con movimiento reducido no se activa.
 */
type ConPermiso = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<'granted' | 'denied'> };

export function initParallax(): void {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  if (!hero) return;
  const capas = Array.from(hero.querySelectorAll<HTMLElement>('[data-prof]')).map((el) => ({
    prof: Number(el.dataset.prof) || 0,
    x: gsap.quickTo(el, 'x', { duration: 0.9, ease: 'power3.out' }),
    y: gsap.quickTo(el, 'y', { duration: 0.9, ease: 'power3.out' }),
  }));
  const AMPLITUD = 26; // px de desplazamiento máximo de la capa más profunda

  // nx, ny en -1..1
  const mover = (nx: number, ny: number): void => {
    for (const c of capas) { c.x(nx * AMPLITUD * c.prof); c.y(ny * AMPLITUD * 0.6 * c.prof); }
  };

  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (finePointer) {
    hero.addEventListener('pointermove', (e) => {
      mover((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    });
    hero.addEventListener('pointerleave', () => mover(0, 0));
    return;
  }

  // Giroscopio: inclinación respecto de la posición en que se sostiene el teléfono al empezar.
  let base: { b: number; g: number } | null = null;
  const onOrientacion = (e: DeviceOrientationEvent): void => {
    if (e.beta == null || e.gamma == null) return;
    if (!base) base = { b: e.beta, g: e.gamma };
    const nx = gsap.utils.clamp(-1, 1, (e.gamma - base.g) / 20);
    const ny = gsap.utils.clamp(-1, 1, (e.beta - base.b) / 20);
    mover(nx, ny);
  };
  const escuchar = (): void => window.addEventListener('deviceorientation', onOrientacion, { passive: true });

  const DOE = window.DeviceOrientationEvent as ConPermiso | undefined;
  if (!DOE) return;
  // En iPhone (requestPermission) NO se pide permiso: el cartel del sistema aparecía en el primer toque del hero,
  // justo cuando la persona apoya el dedo para pintar, y le robaba el gesto al pincel. Ahí el parallax queda quieto.
  // En Android el giroscopio funciona sin pedir nada.
  if (typeof DOE.requestPermission === 'function') return;
  escuchar();
}
