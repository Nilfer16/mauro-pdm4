/**
 * Pincel que revela a «Maurito» (foto de pelea) sobre «Mauro» (foto de calle) justo donde pasa el cursor o el dedo.
 *
 * - Mouse: sigue al cursor y deja una estela orgánica con borde rojo y chispas que se cierra sola.
 * - Dedo: si el toque cae SOBRE EL CUERPO de Mauro (píxel opaco del PNG recortado), el dedo es el pincel y la
 *   página no scrollea mientras se arrastra. Si cae fuera (fondo, costados, texto), scrollea normal.
 *   La prueba se hace con el canal alfa de la foto base dibujada una vez en un canvas oculto.
 *   Se usan eventos táctiles no pasivos: es la única forma fiable de frenar el scroll en Safari de iPhone
 *   (preventDefault en pointerdown no lo frena). Durante el trazo se avisa a Lenis («pincel:inicio» / «pincel:fin»).
 * - Al entrar en pantalla en celular hace una pasada de demostración y después muestra «Pasá el dedo».
 *
 * «Modo pelea» ya no se dibuja en el canvas: es una <img> real (la foto con guantes) que se destapa con un
 * clip-path circular en CSS desde el botón. Así no depende del tamaño del canvas, del devicePixelRatio
 * ni de que el bucle de dibujo esté corriendo (ver README → «Modo pelea»).
 */

type Punto = { x: number; y: number; r: number; vida: number; nacio: number; semilla: number };
type Chispa = { x: number; y: number; vx: number; vy: number; r: number; vida: number; nacio: number };

const ROJO = '#ff2b3a';
const VIDA_PUNTO = 1100; // ms que tarda en cerrarse cada mancha
const VIDA_CHISPA = 700;
const UMBRAL_ALFA = 40;  // 0–255: desde cuánto se considera «cuerpo»

export function initRevelar(opts: { reduceMotion: boolean; finePointer: boolean }): void {
  const fig = document.querySelector<HTMLElement>('[data-revelar]');
  const lienzo = fig?.querySelector<HTMLCanvasElement>('[data-lienzo]');
  const boton = document.querySelector<HTMLButtonElement>('[data-modo]');
  const pista = fig?.querySelector<HTMLElement>('[data-pista]');
  const dedo = fig?.querySelector<HTMLElement>('[data-dedo-pista]');
  const base = fig?.querySelector<HTMLImageElement>('.hero__base');
  if (!fig || !lienzo || !boton) return;

  /* ---------- Modo pelea (CSS): círculo que crece desde el botón ---------- */
  const setCompleto = (si: boolean): void => {
    const rf = fig.getBoundingClientRect();
    const rb = boton.getBoundingClientRect();
    const cx = Math.min(Math.max(rb.left + rb.width / 2 - rf.left, 0), rf.width);
    const cy = Math.min(Math.max(rb.top + rb.height / 2 - rf.top, 0), rf.height);
    fig.style.setProperty('--cx', `${cx}px`);
    fig.style.setProperty('--cy', `${cy}px`);
    fig.classList.toggle('en-pelea', si);
    boton.setAttribute('aria-pressed', String(si));
    ocultarPistas();
  };
  boton.addEventListener('click', () => setCompleto(!fig.classList.contains('en-pelea')));

  if (opts.reduceMotion) return; // sin pincel con movimiento reducido; Modo pelea sigue andando

  const ctx = lienzo.getContext('2d');
  const capa = document.createElement('canvas');
  const cctx = capa.getContext('2d');
  if (!ctx || !cctx) return;

  const foto = new Image();
  foto.decoding = 'async';
  foto.src = (window.innerWidth < 700 ? fig.dataset.peleaChica : fig.dataset.pelea) ?? '';

  let ancho = 0;
  let alto = 0;
  let dpr = 1;
  const puntos: Punto[] = [];
  const chispas: Chispa[] = [];
  let ultimo: { x: number; y: number } | null = null;
  let corriendo = false;

  /* ---------- Modo diagnóstico (?debug): estado del pincel en pantalla, para revisar en el teléfono ---------- */
  const estado: Record<string, string | number | boolean> = {};
  let panel: HTMLElement | null = null;
  const depurar = /[?&]debug\b/.test(location.search)
    ? (evento: string, datos: Record<string, string | number | boolean> = {}): void => {
      if (!panel) {
        panel = document.createElement('pre');
        panel.setAttribute('aria-hidden', 'true');
        panel.style.cssText = 'position:fixed;left:6px;bottom:6px;z-index:200;max-width:calc(100vw - 12px);margin:0;padding:8px;'
          + 'background:rgba(0,0,0,.85);color:#0f0;font:11px/1.35 monospace;white-space:pre-wrap;pointer-events:none;border:1px solid #0f0';
        document.body.appendChild(panel);
      }
      Object.assign(estado, datos, {
        evento, mapa: alfa ? `ok (${alfaOpacos} px)` : `sin mapa (intento ${intentosAlfa})`,
        figura: `${Math.round(ancho)}×${Math.round(alto)}`, lienzo: `${lienzo.width}×${lienzo.height}`,
        pintando, corriendo, puntos: puntos.length,
      });
      panel.textContent = Object.entries(estado).map(([k, v]) => `${k}: ${v}`).join('\n');
    }
    : null;
  if (depurar) {
    window.addEventListener('error', (e) => depurar('error', { error: String(e.message).slice(0, 120) }));
    window.addEventListener('unhandledrejection', (e) => depurar('error', { error: String(e.reason).slice(0, 120) }));
    window.setInterval(() => depurar('tick'), 1000);
  }

  /* ---------- Mapa de alfa: ¿el punto cae sobre el cuerpo? ---------- */
  const MAPA_W = 153; // 1/5 de la foto original (765×1024): sobra para saber si hay cuerpo
  const MAPA_H = 205;
  /*
   * El mapa se arma desde un PNG chico propio (data-alfa), esperando a que esté DECODIFICADO (img.decode()) y
   * verificando que no haya salido vacío. Antes salía de la foto AVIF visible: en la primera carga de un iPhone
   * se dibujaba antes de decodificarse, el mapa quedaba transparente y todo toque contaba como «fuera de Mauro»
   * (el dedo no hacía nada; en la segunda carga, con la imagen ya en memoria, sí andaba).
   */
  let alfa: Uint8ClampedArray | null = null;
  let alfaOpacos = 0;
  let armandoAlfa = false;
  let intentosAlfa = 0;
  const prepararAlfa = (): void => {
    if (armandoAlfa || alfa || intentosAlfa >= 8) return;
    const src = fig.dataset.alfa || base?.currentSrc || base?.src;
    if (!src) return;
    armandoAlfa = true;
    intentosAlfa++;
    const img = new Image();
    const listo = async (): Promise<void> => {
      try { await img.decode(); } catch { /* algunos navegadores no tienen decode(): se sigue igual */ }
      const c = document.createElement('canvas');
      c.width = MAPA_W;
      c.height = MAPA_H;
      const cx = c.getContext('2d', { willReadFrequently: true });
      if (cx) {
        cx.drawImage(img, 0, 0, MAPA_W, MAPA_H);
        try {
          const datos = cx.getImageData(0, 0, MAPA_W, MAPA_H).data;
          let n = 0;
          for (let i = 3; i < datos.length; i += 4) if ((datos[i] ?? 0) > UMBRAL_ALFA) n++;
          // La silueta ocupa ~35 % del recorte: si salió casi vacío, el dibujo falló y se reintenta.
          if (n > MAPA_W * MAPA_H * 0.08) { alfa = datos; alfaOpacos = n; }
        } catch { /* sin mapa: se usa la zona aproximada */ }
      }
      armandoAlfa = false;
      if (!alfa) window.setTimeout(prepararAlfa, 700);
      depurar?.('mapa');
    };
    img.onload = () => { void listo(); };
    img.onerror = () => { armandoAlfa = false; window.setTimeout(prepararAlfa, 1000); };
    img.src = src;
  };
  prepararAlfa();

  /** x, y en coordenadas del lienzo (px CSS). Mira también los vecinos para no fallar en el borde del recorte. */
  const sobreCuerpo = (x: number, y: number): boolean => {
    if (!alfa) {
      // Sin mapa (no cargó o se perdió): se reintenta y, mientras, se usa la zona central del cuerpo
      // para que el pincel nunca quede inutilizable.
      prepararAlfa();
      const fx = x / ancho;
      const fy = y / alto;
      return fx > 0.2 && fx < 0.8 && fy > 0.06 && fy < 0.97;
    }
    const mx = Math.round((x / ancho) * (MAPA_W - 1));
    const my = Math.round((y / alto) * (MAPA_H - 1));
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const px = mx + dx;
        const py = my + dy;
        if (px < 0 || py < 0 || px >= MAPA_W || py >= MAPA_H) continue;
        if ((alfa[(py * MAPA_W + px) * 4 + 3] ?? 0) > UMBRAL_ALFA) return true;
      }
    }
    return false;
  };

  const medir = (): void => {
    // offsetWidth/Height: tamaño de layout, sin las transformaciones del scroll ni del parallax.
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    ancho = fig.offsetWidth;
    alto = fig.offsetHeight;
    for (const c of [lienzo, capa]) {
      c.width = Math.max(1, Math.round(ancho * dpr));
      c.height = Math.max(1, Math.round(alto * dpr));
    }
    pedirCuadro();
  };

  const radioBase = (): number => Math.max(34, ancho * 0.12);

  let pintoAlgunaVez = false;
  function ocultarPistas(): void {
    pista?.classList.add('oculta');
    dedo?.classList.add('oculta');
  }

  const agregar = (x: number, y: number, fuerza = 1, demo = false): void => {
    const ahora = performance.now();
    if (ultimo) {
      // Interpola para que la estela no tenga huecos con movimientos rápidos.
      const dx = x - ultimo.x;
      const dy = y - ultimo.y;
      const dist = Math.hypot(dx, dy);
      for (let i = 7; i < dist; i += 7) {
        const t = i / dist;
        puntos.push({ x: ultimo.x + dx * t, y: ultimo.y + dy * t, r: radioBase() * fuerza, vida: VIDA_PUNTO, nacio: ahora, semilla: Math.random() * 10 });
      }
      if (dist > 18) {
        for (let k = 0; k < 2; k++) {
          const ang = Math.atan2(dy, dx) + Math.PI + (Math.random() - 0.5) * 1.4;
          const vel = 0.12 + Math.random() * 0.25;
          chispas.push({ x, y, vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel, r: 2 + Math.random() * 5, vida: VIDA_CHISPA, nacio: ahora });
        }
      }
    }
    puntos.push({ x, y, r: radioBase() * fuerza, vida: VIDA_PUNTO, nacio: ahora, semilla: Math.random() * 10 });
    ultimo = { x, y };
    if (puntos.length > 600) puntos.splice(0, puntos.length - 600);
    if (!demo) { pintoAlgunaVez = true; ocultarPistas(); }
    pedirCuadro();
  };

  // Mancha con borde irregular: un círculo deformado con ondas.
  const mancha = (c: CanvasRenderingContext2D, p: Punto, r: number, t: number): void => {
    const lados = 18;
    c.moveTo(p.x + r, p.y);
    for (let i = 1; i <= lados; i++) {
      const a = (i / lados) * Math.PI * 2;
      const onda = 1 + 0.09 * Math.sin(a * 3 + p.semilla + t * 0.004) + 0.05 * Math.sin(a * 5 - p.semilla);
      c.lineTo(p.x + Math.cos(a) * r * onda, p.y + Math.sin(a) * r * onda);
    }
    c.closePath();
  };

  const dibujar = (): void => {
    const ahora = performance.now();
    for (let i = puntos.length - 1; i >= 0; i--) if (ahora - puntos[i].nacio > puntos[i].vida) puntos.splice(i, 1);
    for (let i = chispas.length - 1; i >= 0; i--) if (ahora - chispas[i].nacio > chispas[i].vida) chispas.splice(i, 1);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, ancho, alto);
    const radioDe = (p: Punto): number => p.r * Math.pow(1 - (ahora - p.nacio) / p.vida, 0.55);

    // 1) Borde rojo: solo el anillo (formas grandes menos formas chicas).
    ctx.beginPath();
    for (const p of puntos) mancha(ctx, p, radioDe(p) + 5, ahora);
    ctx.fillStyle = ROJO;
    ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    for (const p of puntos) mancha(ctx, p, radioDe(p), ahora);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';

    // 2) Interior: fondo negro (tapa la foto de calle) y encima la foto de pelea.
    cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cctx.globalCompositeOperation = 'source-over';
    cctx.clearRect(0, 0, ancho, alto);
    cctx.beginPath();
    for (const p of puntos) mancha(cctx, p, radioDe(p), ahora);
    cctx.fillStyle = '#000';
    cctx.fill();
    if (foto.complete && foto.naturalWidth) {
      cctx.globalCompositeOperation = 'source-atop';
      cctx.drawImage(foto, 0, 0, ancho, alto);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(capa, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 3) Chispas rojas que salen despedidas.
    ctx.fillStyle = ROJO;
    for (const s of chispas) {
      const e = (ahora - s.nacio) / s.vida;
      const dt = ahora - s.nacio;
      ctx.globalAlpha = 1 - e;
      ctx.beginPath();
      ctx.arc(s.x + s.vx * dt, s.y + s.vy * dt, s.r * (1 - e * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

  };

  /*
   * Bucle de dibujo a prueba de iPhone.
   * Antes: una bandera «corriendo» que solo se apagaba desde el propio cuadro. Si Safari perdía ese cuadro pendiente
   * (al ir a WhatsApp, bloquear el teléfono o dejar la página quieta un rato) o un dibujo tiraba un error, la bandera
   * quedaba prendida para siempre y el pincel no volvía a dibujar nada: «paso el dedo y no pasa nada».
   * Ahora: cada cuadro tiene un número; si en 300 ms no se dibujó, se vuelve a pedir; los errores no frenan el bucle.
   */
  let turno = 0;
  let pedidoEn = 0;
  const cuadro = (n: number): void => {
    if (n !== turno) return;               // un pedido viejo: lo reemplazó otro
    let seguir = false;
    try {
      dibujar();
      seguir = puntos.length > 0 || chispas.length > 0;
    } catch {
      seguir = puntos.length > 0;          // si algo falló, se reintenta en el próximo cuadro
    }
    if (seguir) { pedidoEn = performance.now(); requestAnimationFrame(() => cuadro(n)); }
    else corriendo = false;
  };
  function pedirCuadro(): void {
    const ahora = performance.now();
    if (corriendo && ahora - pedidoEn < 300) return; // ya hay un cuadro en camino (y no se perdió)
    corriendo = true;
    pedidoEn = ahora;
    const n = ++turno;
    requestAnimationFrame(() => cuadro(n));
  }

  /** Si iOS liberó la memoria del lienzo (o quedó en 0), se lo vuelve a crear con el tamaño correcto. */
  const asegurarLienzo = (): void => {
    const perdido = (ctx as CanvasRenderingContext2D & { isContextLost?: () => boolean }).isContextLost?.() ?? false;
    if (perdido || lienzo.width < 2 || lienzo.height < 2 || Math.abs(fig.offsetWidth - ancho) > 1) medir();
  };
  lienzo.addEventListener('contextrestored', medir);
  // Al volver a la pestaña o desde el historial: se reinicia el bucle y el lienzo.
  const reanudar = (): void => { corriendo = false; medir(); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reanudar(); });
  window.addEventListener('pageshow', reanudar);

  /** Coordenadas del lienzo a partir de un punto de pantalla (corrige la escala del parallax/scroll). */
  const local = (clientX: number, clientY: number): { x: number; y: number } => {
    const r = fig.getBoundingClientRect();
    return { x: ((clientX - r.left) / r.width) * ancho, y: ((clientY - r.top) / r.height) * alto };
  };

  /* ---------- Mouse (y lápiz) ---------- */
  fig.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    if (fig.classList.contains('en-pelea')) return; // con Modo pelea el mouse no pinta (quedaría debajo de los guantes)
    const p = local(e.clientX, e.clientY);
    agregar(p.x, p.y);
  });
  fig.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') ultimo = null; });
  fig.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') return;
    const p = local(e.clientX, e.clientY);
    ultimo = null;
    agregar(p.x, p.y, 1.25);
  });

  /* ---------- Dedo: pinta solo si el toque empieza sobre el cuerpo ---------- */
  let pintando = false;
  let idToque: number | null = null;
  const buscar = (lista: TouchList): Touch | null => {
    for (let i = 0; i < lista.length; i++) if (lista[i]?.identifier === idToque) return lista[i] ?? null;
    return null;
  };
  const terminar = (): void => {
    if (!pintando) return;
    pintando = false;
    idToque = null;
    ultimo = null;
    fig.classList.remove('pintando');
    document.dispatchEvent(new Event('pincel:fin'));
  };
  /*
   * Los toques se escuchan en el DOCUMENTO, no en la figura. En iPhone, una capa fija por encima (la animación de
   * entrada mientras se va, por ejemplo) podía quedarse con el toque y la figura nunca se enteraba: «si aparece la
   * intro, el dedo no pinta». El documento recibe todos los toques, caigan sobre la capa que caigan; si el punto está
   * sobre el cuerpo de Mauro (por coordenadas y canal alfa), pinta.
   */
  const dentroDeFigura = (x: number, y: number): boolean => {
    const r = fig.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  };
  const menuAbierto = (): boolean => {
    const m = document.querySelector<HTMLElement>('[data-menu]');
    return Boolean(m && !m.hidden);
  };
  document.addEventListener('touchstart', (e) => {
    const t = e.changedTouches[0];
    if (!t || !dentroDeFigura(t.clientX, t.clientY)) return;
    // Los botones, links, la barra y el menú siguen funcionando normal aunque estén encima de la figura.
    const destino = e.target instanceof Element ? e.target : null;
    if (menuAbierto() || destino?.closest('a, button, [data-nav], [data-menu]')) return;
    ocultarPistas();
    // Cada toque nuevo de un dedo arranca de cero: si un toque anterior quedó «colgado» (sin touchend, por ejemplo
    // porque un cartel del sistema le robó el gesto), se cierra acá y este igual pinta. Antes se descartaba.
    terminar();
    if (e.touches.length > 1) return; // dos dedos: zoom/scroll normal
    const p = local(t.clientX, t.clientY);
    const cuerpo = sobreCuerpo(p.x, p.y);
    depurar?.('touchstart', {
      toque: `${Math.round(p.x)},${Math.round(p.y)}`, sobreCuerpo: cuerpo, cancelable: e.cancelable,
      destino: (destino?.className && typeof destino.className === 'string' ? destino.className : destino?.tagName ?? '?').slice(0, 40),
    });
    if (!cuerpo) return; // fuera de Mauro: se deja scrollear
    // Si la página todavía se desliza por inercia, iOS entrega el toque como «no cancelable» y lo usa para frenarla:
    // no se puede bloquear el scroll. Se deja frenar y el próximo toque ya pinta (antes quedaba a medias).
    if (!e.cancelable) return;
    e.preventDefault();                 // sobre Mauro: el dedo es el pincel, la página no se mueve
    // Con Modo pelea activado el pincel pintaba debajo de la foto con guantes y no se veía: se apaga al pintar.
    if (fig.classList.contains('en-pelea')) setCompleto(false);
    asegurarLienzo();
    pintando = true;
    idToque = t.identifier;
    fig.classList.add('pintando');
    document.dispatchEvent(new Event('pincel:inicio'));
    ultimo = null;
    agregar(p.x, p.y, 1.25);
  }, { passive: false });
  document.addEventListener('touchmove', (e) => {
    if (!pintando) return;
    const t = buscar(e.changedTouches);
    if (!t) return;
    e.preventDefault();
    const p = local(t.clientX, t.clientY);
    agregar(p.x, p.y);
    depurar?.('touchmove', { movPrevenido: e.defaultPrevented });
  }, { passive: false });
  document.addEventListener('touchend', (e) => { if (buscar(e.changedTouches)) terminar(); });
  document.addEventListener('touchcancel', terminar);

  /* ---------- Demostración en pantallas táctiles: un ocho sobre el pecho, una sola vez ---------- */
  const demo = (): void => {
    if (opts.finePointer) return;
    const t0 = performance.now();
    const dur = 1600;
    ultimo = null;
    const paso = (): void => {
      if (pintando) return;
      const t = (performance.now() - t0) / dur;
      if (t > 1) {
        ultimo = null;
        // Después de la demo, la manito sobre el pecho hasta que la persona pinte.
        if (!pintoAlgunaVez) dedo?.classList.add('visible');
        return;
      }
      const a = t * Math.PI * 2;
      agregar(ancho * (0.5 + 0.2 * Math.sin(a)), alto * (0.4 + 0.1 * Math.sin(a * 2)), 0.9, true);
      requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  };

  foto.addEventListener('load', pedirCuadro);
  new ResizeObserver(medir).observe(fig);
  medir();
  document.addEventListener('intro:fin', () => {
    window.setTimeout(() => {
      const r = fig.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) demo();
      else if (!opts.finePointer && !pintoAlgunaVez) dedo?.classList.add('visible');
    }, 1700);
  }, { once: true });
}
