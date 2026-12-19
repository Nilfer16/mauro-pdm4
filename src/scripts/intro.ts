import { gsap } from 'gsap';

/** Corre la intro y resuelve cuando la pantalla ya se abrió. Si está desactivada, resuelve enseguida. */
export function correrIntro(): Promise<void> {
  const raiz = document.querySelector<HTMLElement>('[data-intro]');
  const fin = (): void => { document.dispatchEvent(new Event('intro:fin')); };
  if (!raiz || document.documentElement.classList.contains('sin-intro')) {
    raiz?.remove();
    fin();
    return Promise.resolve();
  }
  try { sessionStorage.setItem('intro-vista', '1'); } catch { /* modo privado: no pasa nada */ }

  const num = raiz.querySelector<HTMLElement>('[data-intro-num]');
  const round = raiz.querySelector<HTMLElement>('[data-intro-round]');
  const campanas = Array.from(raiz.querySelectorAll<HTMLElement>('.intro__campanas span'));
  const estado = { v: 0 };

  // Al terminar, la capa se oculta del todo y se quita; con un tope de seguridad por si la animación no termina
  // (en iPhone, una capa fija invisible encima de la página podía quedarse con los toques del pincel).
  let terminada = false;
  const cerrar = (listo: () => void): void => {
    if (terminada) return;
    terminada = true;
    raiz.style.display = 'none';
    raiz.remove();
    fin();
    listo();
  };
  return new Promise((listo) => {
    window.setTimeout(() => cerrar(listo), 4000);
    gsap.timeline({ onComplete: () => cerrar(listo) })
      .to(estado, {
        v: 100, duration: 1.05, ease: 'power2.in',
        onUpdate: () => {
          if (num) num.textContent = String(Math.round(estado.v));
          campanas.forEach((c, i) => c.classList.toggle('on', estado.v >= (i + 1) * 33));
        },
      })
      .to(num, { opacity: 0, scale: 0.8, duration: 0.15 })
      .fromTo(round, { opacity: 0, scale: 1.6 }, { opacity: 1, scale: 1, duration: 0.28, ease: 'back.out(2)' }, '<')
      .to(raiz.querySelector('.intro__centro'), { opacity: 0, duration: 0.15, delay: 0.25 })
      .to(raiz.querySelector('.intro__mitad--a'), { yPercent: -100, duration: 0.6, ease: 'power4.inOut' }, '<')
      .to(raiz.querySelector('.intro__mitad--b'), { yPercent: 100, duration: 0.6, ease: 'power4.inOut' }, '<');
  });
}
