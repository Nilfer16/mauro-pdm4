/** Números que cuentan desde 0 cuando entran en pantalla. Sin JS o con movimiento reducido, quedan fijos. */
export function initContadores(reduceMotion: boolean): void {
  if (reduceMotion) return;
  const els = Array.from(document.querySelectorAll<HTMLElement>('[data-contador]'));
  const fmt = new Intl.NumberFormat('es-AR');
  const correr = (el: HTMLElement): void => {
    const fin = Number(el.dataset.contador);
    const dur = 1200;
    const t0 = performance.now();
    const paso = (): void => {
      const t = Math.min(1, (performance.now() - t0) / dur);
      const e = 1 - Math.pow(1 - t, 3);
      el.textContent = fmt.format(Math.round(fin * e));
      if (t < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  };
  const io = new IntersectionObserver((entradas) => {
    for (const e of entradas) {
      if (e.isIntersecting) { correr(e.target as HTMLElement); io.unobserve(e.target); }
    }
  }, { threshold: 0.6 });
  els.forEach((el) => { el.textContent = '0'; io.observe(el); });
}
