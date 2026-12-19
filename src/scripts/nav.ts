/**
 * Barra: fondo al scrollear, capítulo actual («01 — La pregunta») y menú a pantalla completa.
 *
 * El menú:
 * - Abre un panel fijo a pantalla completa (fuera de <nav>, ver Nav.astro) con foco atrapado adentro.
 * - Bloquea el scroll de atrás: Lenis (evento «menu:cambio») + body fijo con el desplazamiento guardado (iOS).
 * - Se cierra con la X, Escape, el botón atrás del navegador (pushState/popstate) o tocando un capítulo.
 * - Tocar un capítulo cierra y scrollea a esa sección (con Lenis si está activo; si no, scrollIntoView).
 *   Si la sección está fijada (pin), se apunta a su contenedor para caer al principio del tramo.
 */
type ConLenis = Window & { __lenis?: { resize: () => void; scrollTo: (destino: HTMLElement | number, o?: { immediate?: boolean; offset?: number; force?: boolean }) => void } };

export function initNav(): void {
  const nav = document.querySelector<HTMLElement>('[data-nav]');
  const menu = document.querySelector<HTMLElement>('[data-menu]');
  const abrir = document.querySelector<HTMLButtonElement>('[data-abrir]');
  const cerrarBtn = menu?.querySelector<HTMLButtonElement>('[data-cerrar]');
  const capN = document.querySelector<HTMLElement>('[data-cap-n]');
  const capNombre = document.querySelector<HTMLElement>('[data-cap-nombre]');
  if (!nav || !menu || !abrir || !cerrarBtn) return;

  const onScroll = (): void => { nav.classList.toggle('con-fondo', window.scrollY > 40); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  let abierto = false;
  let guardadoY = 0;
  let conHistorial = false;
  let destinoPendiente: HTMLElement | null = null;

  /*
   * Bloqueo del scroll de atrás SIN fijar el body: el panel es opaco y tapa toda la pantalla, así que alcanza con
   * overflow:hidden en <html> (Safari lo respeta desde iOS 16), frenar Lenis y overscroll-behavior:contain en el panel.
   * Fijar el body (position:fixed + top negativo) hacía que al cerrar la página volviera a 0: Lenis y WebKit
   * se quedaban con la página «de una pantalla» y recortaban la restauración.
   */
  const bloquear = (si: boolean): void => {
    guardadoY = window.scrollY;
    document.documentElement.style.overflow = si ? 'hidden' : '';
    document.dispatchEvent(new CustomEvent('menu:cambio', { detail: si }));
    if (!si && Math.abs(window.scrollY - guardadoY) > 2) window.scrollTo(0, guardadoY);
  };

  const irA = (el: HTMLElement): void => {
    const pin = el.parentElement?.classList.contains('pin-spacer') ? el.parentElement : el;
    const lenis = (window as ConLenis).__lenis;
    if (lenis) { lenis.resize(); lenis.scrollTo(pin, { offset: 0, force: true }); }
    else pin.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const abrirMenu = (): void => {
    if (abierto) return;
    abierto = true;
    menu.hidden = false;
    abrir.setAttribute('aria-expanded', 'true');
    bloquear(true);
    try { history.pushState({ menu: true }, ''); conHistorial = true; } catch { conHistorial = false; }
    requestAnimationFrame(() => cerrarBtn.focus());
  };

  /** Cierra sin tocar el historial (lo llaman la X vía history.back(), Escape y popstate). */
  const cerrarMenu = (devolverFoco = true): void => {
    if (!abierto) return;
    abierto = false;
    menu.hidden = true;
    abrir.setAttribute('aria-expanded', 'false');
    bloquear(false);
    if (destinoPendiente) {
      const d = destinoPendiente;
      destinoPendiente = null;
      requestAnimationFrame(() => irA(d));
    } else if (devolverFoco) {
      abrir.focus();
    }
  };

  // Cerrar «por el historial» si abrimos con pushState: así atrás/X/capítulo dejan el historial limpio.
  const pedirCierre = (): void => {
    if (conHistorial && history.state?.menu) history.back();
    else cerrarMenu();
  };
  window.addEventListener('popstate', () => { conHistorial = false; cerrarMenu(); });

  abrir.addEventListener('click', abrirMenu);
  cerrarBtn.addEventListener('click', pedirCierre);
  menu.querySelectorAll<HTMLAnchorElement>('a[data-ir]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.hash.slice(1);
      const el = id ? document.getElementById(id) : null;
      if (!el) return;
      e.preventDefault();
      destinoPendiente = el;
      pedirCierre();
    });
  });

  // Escape y foco atrapado dentro del panel.
  document.addEventListener('keydown', (e) => {
    if (!abierto) return;
    if (e.key === 'Escape') { e.preventDefault(); pedirCierre(); return; }
    if (e.key !== 'Tab') return;
    const focos = Array.from(menu.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'));
    const primero = focos[0];
    const ultimo = focos[focos.length - 1];
    if (!primero || !ultimo) return;
    if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
    else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
  });

  // Links de la barra de escritorio: también con Lenis para que respeten los tramos fijos.
  nav.querySelectorAll<HTMLAnchorElement>('a[data-link-cap]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const el = document.getElementById(a.hash.slice(1));
      if (!el) return;
      e.preventDefault();
      irA(el);
    });
  });

  // Capítulo actual: la sección que cruza el centro de la pantalla.
  const secciones = Array.from(document.querySelectorAll<HTMLElement>('[data-capitulo]'));
  const todos = Array.from(document.querySelectorAll<HTMLAnchorElement>('a[data-ir], a[data-link-cap]'));
  const io = new IntersectionObserver((entradas) => {
    for (const e of entradas) {
      if (!e.isIntersecting) continue;
      const el = e.target as HTMLElement;
      if (capN) capN.textContent = el.dataset.capituloN ?? '';
      if (capNombre) capNombre.textContent = el.dataset.capitulo ?? '';
      todos.forEach((l) => (l.hash === `#${el.id}` ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')));
    }
  }, { rootMargin: '-50% 0px -50% 0px' });
  secciones.forEach((s) => io.observe(s));
}
