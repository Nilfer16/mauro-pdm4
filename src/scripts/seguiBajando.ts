import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * «Seguí bajando»: en las secciones fijadas (pin: el estadio 3D, los rounds y el reloj de los 45 segundos) la gente
 * a veces cree que la página se trabó. Si pasan 2 s sin scroll dentro de una de ellas, aparece abajo al centro
 * una manito que desliza hacia arriba (celular) o un mouse con una flecha (escritorio). Se va apenas se scrollea.
 */
const ESPERA = 2000;

export function initSeguiBajando(): void {
  const aviso = document.createElement('div');
  aviso.className = 'segui';
  aviso.setAttribute('aria-hidden', 'true');
  aviso.innerHTML = `
    <svg class="segui__mano" viewBox="0 0 48 48" width="40" height="40"><path d="M18 26V10a3 3 0 0 1 6 0v12l1-1a3 3 0 0 1 4 0l1 1a3 3 0 0 1 4 0l1 1a3 3 0 0 1 4 2v8c0 6-4 11-10 11h-3c-4 0-7-2-9-5l-6-9a3 3 0 0 1 5-3z" fill="#fff" stroke="#000" stroke-width="2" stroke-linejoin="round"/></svg>
    <svg class="segui__mouse" viewBox="0 0 30 48" width="26" height="42"><rect x="2" y="2" width="26" height="40" rx="13" fill="none" stroke="#fff" stroke-width="2.5"/><rect class="segui__rueda" x="13" y="9" width="4" height="8" rx="2" fill="#ff2b3a"/></svg>
    <svg class="segui__flecha" viewBox="0 0 24 24" width="20" height="20"><path d="M12 4v15m0 0-6-6m6 6 6-6" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
    <span>Seguí bajando</span>`;
  document.body.appendChild(aviso);

  let ultimoMovimiento = performance.now();
  const moverse = (): void => {
    ultimoMovimiento = performance.now();
    aviso.classList.remove('visible');
  };
  for (const ev of ['scroll', 'wheel', 'touchmove', 'keydown'] as const) window.addEventListener(ev, moverse, { passive: true });

  window.setInterval(() => {
    const menuAbierto = document.querySelector('[data-menu]:not([hidden])') !== null;
    const enPin = ScrollTrigger.getAll().some((st) => Boolean(st.pin) && st.isActive);
    const quieto = performance.now() - ultimoMovimiento > ESPERA;
    aviso.classList.toggle('visible', enPin && quieto && !menuAbierto && !document.hidden);
  }, 250);
}
