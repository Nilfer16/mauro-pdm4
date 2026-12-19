/**
 * Arranque diferido de las escenas 3D. Este archivo NO importa Three.js: lo carga con import()
 * cuando la sección está por entrar en pantalla (una pantalla y media antes).
 * Sin WebGL o con movimiento reducido no se carga nada y queda el respaldo (ring-estadio.jpg).
 * El render se pausa cuando la sección sale de pantalla.
 */
import type { Escena, Modo } from './escena';
import { soportaWebGL } from './soporte';

export interface OpcionesArranque {
  seccion: HTMLElement;
  canvas: HTMLCanvasElement;
  modo: Modo;
  /** Se llama con la escena lista (para atar el progreso al scroll). */
  lista?: (escena: Escena) => void;
}

/** ¿Va a haber 3D? (sincrónico: sirve para decidir si se fija la sección con el scroll). */
export function hay3D(reduceMotion: boolean): boolean {
  return !reduceMotion && soportaWebGL();
}

export function arrancarEstadio(o: OpcionesArranque): void {
  let escena: Escena | null = null;
  let cargando = false;
  let visible = false;

  const cargar = async (): Promise<void> => {
    if (cargando) return;
    cargando = true;
    try {
      const mod = await import('./escena');
      const calidad = mod.calidadSugerida();
      o.seccion.dataset.calidad = calidad;
      escena = mod.crearEscena({
        canvas: o.canvas,
        calidad,
        modo: o.modo,
        fondo: import.meta.env.BASE_URL + '3d/estadio-fondo.jpg',
        figura: o.modo === 'entrada' ? import.meta.env.BASE_URL + '3d/mauro-guantes.webp' : undefined,
        figuraVictoria: o.modo === 'entrada' ? import.meta.env.BASE_URL + '3d/mauro-cinturon.webp' : undefined,
        alPrimerCuadro: () => o.seccion.classList.add('con-3d'),
      });
    } catch {
      // Si WebGL falla al crear el contexto, queda el respaldo con la foto.
      o.seccion.classList.add('sin-3d-error');
      return;
    }
    o.lista?.(escena);
    new ResizeObserver(() => escena?.medir()).observe(o.canvas);
    if (visible) escena.iniciar();
  };

  // Se carga cuando la sección está cerca Y la persona ya empezó a moverse por la página
  // (scroll, rueda, toque o teclado). Así Three.js nunca compite con la carga inicial del hero.
  let cerca = false;
  let interactuo = window.scrollY > 0;
  const intentar = (): void => { if (cerca && interactuo) void cargar(); };
  const alInteractuar = (): void => {
    interactuo = true;
    intentar();
    for (const ev of eventos) window.removeEventListener(ev, alInteractuar);
  };
  const eventos = ['scroll', 'wheel', 'touchstart', 'keydown'] as const;
  if (!interactuo) for (const ev of eventos) window.addEventListener(ev, alInteractuar, { passive: true });
  new IntersectionObserver(([e]) => { cerca = Boolean(e?.isIntersecting); intentar(); }, { rootMargin: '150% 0px 150% 0px' }).observe(o.seccion);
  new IntersectionObserver(([e]) => {
    visible = Boolean(e?.isIntersecting);
    if (!escena) return;
    if (visible) escena.iniciar(); else escena.pausar();
  }, { rootMargin: '10% 0px' }).observe(o.seccion);
}
