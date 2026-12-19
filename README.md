# Mauro Stendel vs Momo · «Ganó en 45 segundos» (v5)

> **Después de la pelea (v5, 18/12/2026):** Mauro le ganó a Momo por KO técnico a los 45 segundos del primer round (Infobae, Minutouno, Ahora Misiones). La versión de antes de la pelea quedó en `/antes` (commit y tag `antes-de-la-pelea`; se arma con `node scripts/armar-antes.mjs <build-viejo>`), con barra arriba y noindex.

Página demo **no oficial** hecha por [TriWeb](https://triweb.com.ar) para Mauro Stendel ([@itsmaurito](https://www.instagram.com/itsmaurito/)),
sobre su pelea contra Momo el viernes 18/12/2026 en el Estadio Ciudad de Vicente López. Pelea principal, 3 rounds.

Es una película en scroll: arrancás en la calle con Mauro empresario y terminás adentro del estadio, con él en el ring.

Stack: **Astro 6** (sitio estático) + **TypeScript estricto** + **GSAP / ScrollTrigger** + **Lenis** + **Three.js** (cargado de forma diferida).
Fuentes self-hosted con Fontsource; imágenes optimizadas en el build (AVIF + WebP) con `astro:assets`.

- Producción: https://mauro-pdm4.vercel.app → dominio final https://maurito.triweb.com.ar.
- La versión anterior (v1, la landing simple) quedó en `../respaldo-v1/`.

---

## Cómo correrlo

Requiere Node 22.12 o superior (lo pide Astro 6). En Windows con PowerShell, si `npx` da error de «ejecución de scripts», usá `npx.cmd`.

```bash
npm install
npm run dev        # desarrollo en http://localhost:4321
npm run build      # astro check (tipos) + build estático en dist/
npm run preview    # sirve dist/ en http://localhost:4321
```

| Comando | Qué hace |
|---|---|
| `npm run check` | Solo el chequeo de tipos. |
| `npm run preparar-3d` | Regenera las texturas de la escena 3D en `public/3d/` (correr si cambian las imágenes fuente). |
| `npm run og` | Regenera `public/og.png` (1200×630) desde `og/og.html` con Playwright. |
| `node scripts/capturas.mjs [--reduce] [--video] [--anchos=390,1440]` | Capturas de cada sección en 375, 390, 768 y 1440 px (y video del scroll con `--video`) en `../capturas/`. Necesita el preview corriendo. |
| `node scripts/pruebas.mjs [--motores=webkit,chromium] [--anchos=375,390,768,1440]` | Pruebas automáticas en WebKit (Safari) y Chromium: pincel con el dedo, Modo pelea, menú, «Cargá el golpe» (reto del 99 e historial), sin scroll horizontal. Necesita el preview corriendo. WebKit se instala una vez con `npx.cmd playwright-core install webkit`. |

Los scripts de Playwright usan `playwright-core` con **Edge o Chrome ya instalados**: no descargan navegadores.

---

## Recorrido (capítulos)

| # | Sección | Componente | Qué hace |
|---|---|---|---|
| — | Intro «la campana» | `Intro.astro` + `scripts/intro.ts` | Contador 0→100, tres campanazos, «ROUND 1» y la pantalla se parte en diagonal. Una vez por sesión, nunca con movimiento reducido. |
| 01 | La pregunta | `Hero.astro` | «¿Quién es el pibe este?» se tacha y cae MAURO STENDEL con un golpe y temblor. **Pincel** (`scripts/revelar.ts`) que muestra al boxeador debajo de la remera; **Modo pelea** (`aria-pressed`) le pone los guantes. Parallax 2.5D con mouse y giroscopio (`scripts/parallax.ts`). Al bajar, la cámara atraviesa la figura. |
| 02 | La entrada | `Estadio.astro` + `scripts/estadio/` | Escena 3D: la cámara baja en grúa desde la tribuna hasta el borde del ring (sección fija, atada al scroll). Mauro con guantes se prende en el centro del ring. |
| 03 | Los rounds | `Rounds.astro` | Cinco vendas, una por dedo; la fila corre de costado y cada venda se desenrolla en 3D. |
| 04 | Sus números | `Numeros.astro` + `scripts/contadores.ts` | Sección clara (venda): 17, 1 de 25 entre 5.000, US$ 500, 100, 3. |
| 05 | Momo tiene miedo | `Miedo.astro` | Las citas con link a su fuente; la venda gigante se pega con un golpe. |
| 06 | Cara a cara | `CaraACara.astro` | Pantalla partida con tono de promo: Stendel a color, con luz roja y más grande; Momo en blanco y negro con el azul de su esquina, más chico y atrás (foto real de la presentación: Jaime Olivos / Infobae, solo recortada). |
| 07 | Cargá el golpe | `Golpe.astro` + `scripts/golpe.ts` | **Reto: clavalo en 99.** Mantener apretado (mouse, dedo, barra espaciadora o Enter) carga el medidor y el número sube en vivo; la carga se frena al final (curva 1 − (1 − t)^1,6 en 2 s, el 99 dura ~70 ms). Al soltar: zoom, líneas de velocidad, sacudón, flash rojo y veredicto («¡Clavado!», «Te pasaste» con 100, «Te faltaron N»). Historial de los últimos 12 golpes con mejor golpe y clavados, guardado en el teléfono (`localStorage`, clave `mauro-golpes-v1`) y botón «Borrar». **Si llega a 100 y no soltás** (1,3 s más): K.O. («¡Cuidado, que lo noqueás al Momo!», sacudón, «K.O.» y «Lo dormiste en 0:45»; «K.O.» en el historial). Easter egg: 45 s seguidos apretando = «Aguantaste más que Momo.». Sin imágenes de Momo. El contenido se alinea arriba para que el historial crezca hacia abajo y el botón no se mueva debajo del dedo. |
| 08 | Los 45 segundos | `Ko.astro` + `scripts/ko.ts` | Reloj de round fijado y atado al scroll (0:00 → 0:45 en ~0,9 pantallas; la sección entera ~1,5), barra roja, los cinco momentos sin segundos, «K.O.» con flash y sacudón y el remate. Debajo: resumen con fuentes, lugar del clip (`clipKO` en `site.ts`: vacío = «El video llega pronto» + Kick; YouTube/Instagram se incrustan recién al tocar; X/Kick abren en otra pestaña) y «Compartir por WhatsApp». Con movimiento reducido queda fijo en 0:45. |
| 09 | Seguilo | `Seguilo.astro` | Instagram, X y NUM. |
| — | Pie | `Pie.astro` | Marca, capítulos, fuentes, aviso de demo no oficial y de fotos editadas, link a triweb.com.ar. |

La barra (`Nav.astro` + `scripts/nav.ts`) muestra el capítulo actual («01 — La pregunta»), el botón «Verla en Kick» y un menú a pantalla completa debajo de 1360 px.

### Celular (v4)

- **Pincel con el dedo** (`scripts/revelar.ts`): si el toque cae sobre el cuerpo de Mauro, el dedo es el pincel y la página no
  scrollea; si cae fuera (fondo, costados, texto), scrollea normal. «Sobre el cuerpo» se decide con el canal alfa de
  `mauro-remera-recorte.png`, dibujado una vez en un canvas oculto chico (153×205). Usa eventos táctiles no pasivos
  (`touchstart`/`touchmove` con `preventDefault`), que es lo único que frena el scroll en Safari de iPhone, y frena Lenis
  mientras se pinta. La figura ocupa el 80 % del ancho para dejar costados libres. Después de la demostración aparece la
  manito «Pasá el dedo», que se va cuando la persona pinta.
- **Modo pelea**: ya no se dibuja en el canvas. Es una `<img>` real con la foto de guantes que se destapa con un
  `clip-path: circle()` que crece desde el botón (`--cx`/`--cy`), más un anillo rojo en CSS. No depende del tamaño del canvas,
  del `devicePixelRatio`, de que la imagen esté cargada en JS ni de que el bucle de dibujo esté corriendo.
- **Menú**: el panel vive **fuera** de `<nav>`. La barra usa `backdrop-filter` al scrollear, y esa propiedad la convierte en
  el contenedor de sus hijos `position: fixed`: el panel quedaba encerrado en los 64 px de la barra y no se veía (solo
  después de scrollear). Ahora es un diálogo a pantalla completa (`100dvh`, z-index 100, sobre el 3D, el grano y la barra),
  con foco atrapado, cierre con la X, Escape y el botón atrás (pushState), respeta la muesca (`env(safe-area-inset-*)`) y
  bloquea el scroll de atrás con `overflow: hidden` + Lenis detenido (sin fijar el body, que hacía volver la página a 0).
- **La pregunta del hero**: aparece limpia, se lee un segundo, la cruza un trazo rojo fino a media altura y recién ahí cae el nombre.
- Textos de 16 px como mínimo; `100dvh` en las secciones de altura completa no fijadas (en las fijadas con pin queda `100svh`,
  que no cambia cuando aparece o se va la barra de Safari y así el pin no salta); `ScrollTrigger.config({ ignoreMobileResize: true })`.
- «Cargá el golpe» vibra al soltar donde el navegador lo permite (Android; Safari de iPhone no tiene esa API).

**Contenido:** todo sale de `src/data/site.ts`, con su fuente (se ven en el pie). Lo que no se puede verificar va como «a confirmar».

---

## La escena 3D

Código en `src/scripts/estadio/`:

- `index.ts` — **no importa Three.js**. Decide si hace falta 3D y lo carga con `import('./escena')` cuando la sección está
  a menos de una pantalla y media **y** la persona ya empezó a scrollear (o tocó/usó el teclado). Pausa el render cuando la
  sección sale de pantalla (IntersectionObserver).
- `soporte.ts` — detección de WebGL sin cargar Three.
- `escena.ts` — la escena, con dos modos:
  - **entrada**: la cámara recorre una curva (tribuna → grúa → borde del ring) según el progreso del scroll; Mauro aparece cuando «se prende» su foco (entre el 42 % y el 72 % del recorrido).
  - **noche**: ring vacío, más oscuro, la cámara orbita y los focos barren.

Qué hay en la escena: plataforma y lona; 4 postes con esquineros (rojo = Stendel, azul = Momo); 12 cuerdas rojas como tubos
que se mecen en el vertex shader; haces de luz volumétricos (conos aditivos con ruido en el shader) y luces reales; niebla;
polvo en la luz (partículas); humo bajo sobre la lona (tapa las piernas del recorte); de fondo, la tribuna de
`ring-estadio.jpg` desenfocada en una cúpula cilíndrica; y Mauro (`mauro-guantes-recorte.png`) como plano que siempre mira a cámara,
con contraluz rojo en el borde.

### Modos de calidad

`calidadSugerida()` en `escena.ts`:

| | Alta | Baja |
|---|---|---|
| Cuándo | el resto | `navigator.hardwareConcurrency <= 4` o `navigator.deviceMemory <= 4` |
| Pixel ratio | hasta 1,75 | 1 |
| Antialias | sí | no |
| Partículas de polvo | 1400 | 350 |
| Haces de luz | 6 | 4 |
| Sombras (Mauro sobre la lona) | sí (solo en la entrada) | no |

La calidad elegida queda en `data-calidad` de la sección (útil para revisar en DevTools). Safari no expone `deviceMemory`;
en iPhone decide la cantidad de núcleos que informe el navegador.

### Respaldos

- **Sin WebGL** (o si falla al crear el contexto): queda `ring-estadio.jpg` con un parallax suave y los textos visibles.
- **Movimiento reducido** (`prefers-reduced-motion`): sin Lenis, sin 3D, sin temblores ni intro; todo en su estado final
  (la fila de Rounds baja de línea). El pincel queda desactivado; «Modo pelea» sigue funcionando.
- **Sin JS**: a los 4,5 s se muestra todo (script inline en `index.astro`).
- El lienzo 3D es `aria-hidden`; lo que muestra está repetido en texto HTML (sede, fecha, «Esquina roja: Mauro Stendel»).

### Texturas del 3D

Viven en `public/3d/` y se generan con `npm run preparar-3d` desde `src/assets/`:
`estadio-fondo.jpg` (tribuna desenfocada), `estadio.jpg` y `mauro-guantes.webp` (recorte con transparencia).

---

## Cómo cambiar las imágenes

| Archivo | Dónde se ve | Notas |
|---|---|---|
| `src/assets/hero/mauro-remera-recorte.png` | Hero: capa de base | Las tres del hero tienen **el mismo lienzo (765×1024), la misma pose y la cara en el mismo lugar**: el pincel pinta una encima de la otra. Si cambiás una, cambiá las tres alineadas. |
| `src/assets/hero/mauro-boxeo-recorte.png` | Hero: lo que revela el pincel | |
| `src/assets/hero/mauro-guantes-recorte.png` | Hero: Modo pelea; escena 3D | Después: `npm run preparar-3d`. |
| `src/assets/escenas/ring-estadio.jpg` | Fondo del 3D y respaldo sin WebGL | Después: `npm run preparar-3d`. |
| `src/assets/escenas/vendas-textura.jpg` | Fondo de los rounds | |
| `src/assets/escenas/guantes-colgados.jpg` | Cargá el golpe | |
| `src/assets/fotos/mauro.jpg` | Sus números (barco, en B/N) | Foto real de su Instagram. |
| `src/assets/fotos/maurito.jpg` | Cara a cara, esquina roja | Foto real de su Instagram. |
| `src/assets/fotos/maurito-ring.jpg` | Momo tiene miedo | Foto real de su Instagram. |
| `src/assets/fotos/momo.jpg` | Cara a cara, esquina azul | Foto real de la presentación de PDM IV (Jaime Olivos / Infobae), solo recortada. El B/N y el azul son CSS. |
| `og/fuentes/mauro-guantes.png` | Imagen para redes | Después: `npm run og`. |

Astro genera las versiones AVIF/WebP en el build: no subas imágenes comprimidas a mano.

**Reglas:** nada de fotos con armas (tampoco recortadas), no generar imágenes nuevas de Mauro (usar las del zip de assets),
nada de logos de Párense de Manos, Paren la Mano, Kick ni Twitch. Las fotos del hero y del 3D están editadas con IA a partir de
una foto real suya (post del 04/11/2026), y el pie de la página lo aclara.

---

## Imagen para redes (Open Graph)

`public/og.png` (1200×630, ~300 KB) se genera renderizando `og/og.html` con Playwright: `npm run og`.
Se comprime con paleta para quedar cerca de 300 KB (WhatsApp a veces no muestra vistas previas más pesadas).

---

## Deploy en Vercel con subdominio de TriWeb

El proyecto está en Vercel como `mauro-pdm4` (https://mauro-pdm4.vercel.app) con el dominio **`maurito.triweb.com.ar`**.
`vercel.json` define el build, caché de un año para `/_astro/*`, dos headers de seguridad y una redirección permanente
(308) de `mauro.triweb.com.ar` (dominio anterior) a `https://maurito.triweb.com.ar` con la misma ruta.

Para volver a subir cambios, desde esta carpeta (en Windows, `npx.cmd`: PowerShell bloquea `npx.ps1`):

```bash
npx.cmd vercel deploy --prod
```

DNS de `triweb.com.ar` en Hostinger (Dominios → triweb.com.ar → DNS):

| Tipo | Nombre | Valor | Estado |
|---|---|---|---|
| `CNAME` | `maurito` | `3a8f06ae8378b71b.vercel-dns-017.com` | Cargado y verificado (19/11/2026) |
| `CNAME` | `mauro` | `3a8f06ae8378b71b.vercel-dns-017.com` | Opcional: solo hace falta para que funcione la redirección del dominio viejo |

Para comprobar: `npx.cmd vercel domains verify maurito.triweb.com.ar`. Vercel emite el certificado HTTPS solo.
Si cambia el subdominio, actualizá `SITE_URL` en `astro.config.mjs` (de ahí salen canonical, Open Graph, Twitter, JSON-LD y sitemap).

Para un proyecto nuevo desde cero: `npx vercel login`, `npx vercel deploy --prod`, y en el panel de Vercel
Settings → Domains → Add, con el CNAME que indique Vercel.

---

## Activar el SEO

Hoy la página **no se indexa a propósito** (demo no oficial que Mauro no aprobó): `noindex, nofollow` y `robots.txt` bloquea todo.

1. `src/data/site.ts`, línea 10: `export const SEO_INDEXABLE = true;`
2. Reemplazá `public/robots.txt` por:

   ```
   User-agent: *
   Allow: /

   Sitemap: https://maurito.triweb.com.ar/sitemap-index.xml
   ```

3. `npm run build` y deploy.

El resto ya está: title y description, canonical, Open Graph y Twitter Card, JSON-LD `SportsEvent` y sitemap.

---

## Lighthouse (móvil)

Informes en `informes/lighthouse/` (HTML + JSON), con explicación en `informes/lighthouse/LEEME.md`.

| Versión | Performance | Accesibilidad | Buenas prácticas | SEO |
|---|---|---|---|---|
| Publicada (`noindex`) | 96 | 100 | 100 | 69 (solo por el `noindex`) |
| Con `SEO_INDEXABLE = true` | 96 | 100 | 100 | 100 |

---

## Accesibilidad

HTML semántico (una `<table>` real en Cara a cara, `<dl>` en números y datos), contraste AA, `alt` en todas las fotos,
link «Saltar al contenido», foco visible, blancos de toque de 44 px o más, «Modo pelea» con `aria-pressed`, el golpe se
carga también con teclado, el reloj de los 45 segundos con `role="timer"`, y lienzos con `aria-hidden` y su contenido en texto.
Sin scroll horizontal en 375, 390, 768 y 1440 px (comprobado con `scripts/capturas.mjs`).

**Giroscopio en iPhone:** iOS pide permiso para usar el movimiento del teléfono. Se pide una sola vez, al primer toque dentro
del hero (el navegador muestra su propio cartel). Si se rechaza, el parallax queda quieto y todo lo demás funciona igual.

---

## Pendientes «a confirmar»

| Pendiente | Cómo se ve hoy | Dónde se cambia |
|---|---|---|
| **Clip oficial del KO** | «El video llega pronto» + botón al canal de Kick | `clipKO` en `src/data/site.ts`: pegar la URL oficial (YouTube, Instagram, X o Kick). Nunca descargar ni recortar la transmisión. |
| **Cinturón** | Foto de Mauro con un cinturón dorado genérico (IA, sin logos) al final del estadio | No está verificado en medios que haya habido cinturón: `resultado.cinturonConfirmado` en `site.ts`. |
| **Clics en «Hablemos»** | Evento `Hablemos` con `@vercel/analytics` (sin cookies) | Los eventos propios necesitan el plan Pro de Vercel y Web Analytics activado en el panel del proyecto. |
| **Nombre del organizador** | «Luquitas Rodríguez» en Organiza y «Luquita Rodríguez» en la transmisión | `src/data/site.ts:23` y `:24`: unificar (el canal de Kick es `luquitarodriguez`). |
| **Minutos del video de la presentación** («¿Quién es el pibe este?» y «Momo tiene miedo») | Link al video sin minuto | `src/data/site.ts:91`: agregar `&t=XXs`. La cita enlaza desde `Miedo.astro` (sale de esa fuente). |
| **Post de la cita «Todos conocen a Mauro…»** | «Mauro, en Instagram», sin link | `src/components/Numeros.astro:12`; sumarlo a `fuentes` en `site.ts`. |
| **KM Boxing Club (West Palm Beach)** | No aparece | En su Instagram (02/11/2026, `instagram.com/p/DfQFn7tlHXo`) entrena con el cartel de «KM Boxing Club»; falta confirmar la ciudad antes de sumarlo. |

---

Demo no oficial creada por TriWeb para Mauro Stendel. No está asociada a Párense de Manos, Paren la Mano ni a las plataformas de transmisión.

---

## Scripts de la v5

- `node scripts/pruebas.mjs --url=http://localhost:4322/` (con `npx.cmd astro preview --port 4322`): WebKit y Chromium a 375/390/768/1440. `--aguante` suma el easter egg de 45 s (Chromium 1440).
- `node scripts/capturas.mjs --url=…`: capturas de cada sección, incluidas la victoria del estadio y el reloj.
- `node scripts/video.mjs --url=…`: video corto de celular (final del estadio, reloj de los 45 s y el golpe hasta el K.O.).
- `node scripts/armar-antes.mjs <build-viejo>`: rearma `public/antes`.
