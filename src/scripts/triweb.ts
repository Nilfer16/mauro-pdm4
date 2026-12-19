import { track } from '@vercel/analytics';

/**
 * Cuenta los clics en «Hablemos» (bloque TriWeb) como evento propio de Vercel Web Analytics.
 * Sin cookies ni terceros. En local no se envía nada. Los eventos propios necesitan el plan Pro de Vercel
 * y Web Analytics activado en el panel del proyecto: si no, track() no hace nada visible.
 */
export function initTriweb(): void {
  document.querySelectorAll<HTMLAnchorElement>('[data-evento]').forEach((a) => {
    a.addEventListener('click', () => {
      try { track(a.dataset.evento ?? 'Clic'); } catch { /* sin analytics */ }
    });
  });
}
