import { gsap } from 'gsap';

/** Cuenta regresiva hasta el 18/12 (00:00 de Buenos Aires). Cada cifra que cambia gira (sin giro con movimiento reducido). */
export function initCuenta(reduceMotion: boolean): void {
  const raiz = document.querySelector<HTMLElement>('[data-cuenta]');
  if (!raiz?.dataset.objetivo) return;
  const objetivo = new Date(raiz.dataset.objetivo).getTime();
  const cajas = Object.fromEntries(['d', 'h', 'm', 's'].map((u) => [u, raiz.querySelector<HTMLElement>(`[data-u="${u}"]`)]));
  const dos = (n: number): string => String(n).padStart(2, '0');

  const pintar = (caja: HTMLElement | null, valor: string): void => {
    if (!caja) return;
    // Ajustar la cantidad de cifras (por si los días pasan a tener una o tres).
    while (caja.children.length < valor.length) {
      const s = document.createElement('span');
      s.className = caja.firstElementChild?.className ?? '';
      caja.appendChild(s);
    }
    while (caja.children.length > valor.length) caja.lastElementChild?.remove();
    [...valor].forEach((c, i) => {
      const el = caja.children[i] as HTMLElement;
      if (el.textContent === c) return;
      el.textContent = c;
      if (!reduceMotion) gsap.fromTo(el, { rotateX: -90, opacity: 0 }, { rotateX: 0, opacity: 1, duration: 0.45, ease: 'back.out(2)' });
    });
  };

  const tick = (): void => {
    const seg = Math.floor(Math.max(0, objetivo - Date.now()) / 1000);
    pintar(cajas.d ?? null, dos(Math.floor(seg / 86400)));
    pintar(cajas.h ?? null, dos(Math.floor((seg % 86400) / 3600)));
    pintar(cajas.m ?? null, dos(Math.floor((seg % 3600) / 60)));
    pintar(cajas.s ?? null, dos(seg % 60));
  };
  tick();
  window.setInterval(tick, 1000);
}
