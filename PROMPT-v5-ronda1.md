# Prompt para Claude Code · Maurito v5, ronda 1: «Ganó en 45 segundos» (solo local)

## Modelo recomendado
## Claude Code: Sonnet 5.5. Son varias animaciones sobre un sitio que ya funciona; no hace falta Opus.
## Chat: Sonnet 5.5.

---

## Contexto y regla principal

Proyecto `mauro-pdm4`. Está publicado en `https://maurito.triweb.com.ar`. En esta PC, PowerShell bloquea `npx`, así que usá `npx.cmd`.

**REGLA: no publiques nada.** No corras `vercel deploy` ni toques producción. Todo se trabaja y se prueba en local. Nil la revisa y recién con su ok se publica, en otro paso.

**Antes de cambiar nada:**
1. Hacé un commit de git del estado actual (o una copia de la carpeta si no hay git): es la «versión antes de la pelea».
2. Generá el build de esa versión (`npm run build`) y guardalo para el punto 8.

## La pelea (datos verificados)

- **Resultado:** Mauro le ganó a Momo por **KO técnico a los 45 segundos del primer round**. Párense de Manos IV, 18/12/2026, pelea sin casco.
- **Cómo fue:** lo mandó dos veces a la lona y el árbitro detuvo el combate.
  - Fuentes: Infobae (https://www.infobae.com/teleshow/2026/12/18/parense-de-manos-iv-en-vivo-asi-comenzo-el-evento-que-reune-influencers-streamers-y-futbolistas-en-el-ring/), Minutouno (https://www.minutouno.com/espectaculos/sorpresa-la-pelea-del-parense-manos-2026-momo-benavides-y-maurito-stendel-kot-el-primer-round-n6357646), Ahora Misiones (https://www.ahoramisiones.com.ar/2026/12/25-segundos-y-dormir-andoni-noqueo.html).
  - Un medio dice 44 s: usá «45 segundos».
- **Momo era el favorito:** en 1xBet pagaba 1.35 contra 2.70 de Mauro, «el favoritismo más marcado de toda la cartelera». Fuente: https://apuestasonline.net/blog/apuestas-parense-de-manos/
- **Cinturón:** lo afirma Nil; no está verificado en medios. Usá un **cinturón dorado genérico, sin logos ni nombres de ninguna organización**.

Agregá todas estas fuentes a `site.ts` y a la sección de fuentes.

## Cambios (sin agregar secciones ni alargar la página)

### 1. Hero
- «MAURO STENDEL» sigue siendo el centro.
- Cuando cae su nombre, cae encima un **sello rojo «GANADOR»** (rotado, con golpe y sacudón) y debajo «KO técnico · 0:45 · Párense de Manos IV».
- El resto del hero (pincel, «Modo pelea») queda igual.

### 2. El anuncio «Mauro vs. Momo»
- Aparecen las cuotas **1.35 (Momo) / 2.70 (Mauro)** con la etiqueta «Los favoritos según las apuestas».
- Al scrollear, cae un **sello rojo «K.O. 0:45»** sobre el lado de Momo. El lado de Mauro se ilumina.

### 3. Estadio 3D: termina en victoria
Es la animación que ya existe.
- Cuando vuelve a presentarse a Mauro, el texto agrega **«GANADOR»**.
- Al llegar al final del scroll de esa sección, la figura de Mauro que se usa hoy en la escena pasa (fundido rápido + flash) a **`src/assets/fotos/mauro-cinturon-recorte.png`**: Mauro con los brazos arriba levantando el cinturón.
  - **La imagen ya está en el proyecto:** PNG con fondo transparente, 864×1152. Al lado está `mauro-cinturon-original.jpg`, con el fondo negro de estudio, por si hace falta.
  - Fue editada con IA a partir de una foto real. Sumá esa aclaración al pie, junto a la que ya existe sobre las fotos editadas.
  - Alineá la nueva figura para que los pies y la cabeza caigan más o menos donde estaba la anterior. El cinturón sobresale arriba, así que dejale espacio.
- Con el cambio: focos más intensos, flashes de cámaras y confeti dorado y rojo (menos partículas en celular).

### 4. La cuenta regresiva pasa a «Los 45 segundos»
Reemplazá la sección de la cuenta regresiva (borrá el `.ics` y todo lo que hable de la pelea en futuro):
- **Reloj de round fijado (pin) y atado al scroll.** Corre de 0:00 a 0:45 mientras bajás. La sección entera ocupa más o menos **1,5 pantallas de scroll**, para que pase rápido.
- Arriba «ROUND 1». Debajo, una barra roja de progreso.
- Van apareciendo los momentos, en este orden:
  1. «Suena la campana»
  2. «Mauro sale a presionar»
  3. «Primera caída» (en rojo)
  4. «Segunda caída» (en rojo)
  5. «El réferi para la pelea»
  - No muestres el segundo de cada momento: no está confirmado. Repartilos en el recorrido.
- **En 0:45:** cae un «K.O.» gigante, con sello rojo, flash y sacudón. Después aparece: *«Lo que tardaste en bajar hasta acá: eso duró Momo.»*
- **Al final de la sección,** un lugar para el clip: un campo `clipKO` vacío en `site.ts`.
  - Mientras esté vacío: «El video llega pronto» y un botón al canal de Kick.
  - Con una URL oficial (YouTube, Instagram, X o Kick): una imagen fija que carga el embed solo al tocar.
  - Nunca descargues ni recortes la transmisión.
- **Con movimiento reducido:** el reloj fijo en 0:45 con «K.O.» y la lista de momentos.

### 5. Juego «Cargá el golpe»
- Al llegar al 100 %, en lugar de «se rompió la máquina»: **«¡Cuidado, que lo noqueás al Momo!»**, con sacudón, «K.O.» y «Lo dormiste en 0:45».
- **Easter egg:** si mantenés apretado **45 segundos seguidos**, aparece «Aguantaste más que Momo.».
- Sin imágenes de Momo.

### 6. «Seguí bajando» (la gente se traba en las secciones fijadas)
En todas las secciones con pin, sobre todo el estadio 3D y la nueva del reloj:
- si pasan **2 segundos sin scroll**, aparece abajo al centro una **manito que desliza hacia arriba** con «Seguí bajando»;
- se va apenas el usuario scrollea;
- en celular se muestra la manito; en escritorio, una flecha con el mouse.

### 7. Bloque de TriWeb
Al final de la página, antes del pie, dentro de la sección «Seguilo»:
- texto: «Esta página la hizo TriWeb. ¿Querés una así para tu proyecto?»;
- botón «Hablemos» a https://triweb.com.ar, y link a https://instagram.com/triweb_73;
- un evento simple que cuente los clics en «Hablemos» (Vercel Web Analytics custom event o similar, sin cookies de terceros).

Sumá también:
- un botón **«Compartir por WhatsApp»** con el link de la página;
- una **imagen de vista previa (OG) nueva** con «MAURO STENDEL · GANADOR · K.O. 0:45».

### 8. Versión «antes de la pelea»
- Copiá el build del paso inicial a `/antes`, para que quede en `maurito.triweb.com.ar/antes` al publicar.
  - Con una franja fija arriba: «Esta era la página antes de la pelea · Ver cómo quedó →», que lleva a `/`.
  - Que no se indexe.
- En la página nueva, en el menú y en el pie, un link chico: **«Ver cómo era antes de la pelea»**.

### 9. Textos y SEO
- Título y descripción: «Mauro Stendel ganó por KO en 45 segundos · Párense de Manos IV».
- El JSON-LD pasa a ser un evento terminado.
- El SEO sigue apagado.

## Reglas
- Cada dato con fuente. Lo no verificado va «a confirmar».
- Sin logos de Párense de Manos, Paren la Mano, Kick ni Twitch.
- Sin imágenes de Momo.
- No generar imágenes nuevas con IA (la del cinturón ya está hecha).
- Picante sí, pero sin burlas al físico de Momo.

## Cómo terminar (sin publicar)

1. `npm run build` sin errores. Pruebas de Playwright en WebKit y en Chromium, a 375, 390, 768 y 1440 px, sin scroll horizontal.
2. Levantá la página en local para la red de la casa: `npm run dev -- --host`. Pasale a Nil:
   - la dirección para la compu (`http://localhost:4321`);
   - la dirección para el iPhone con el mismo wifi (`http://<IP-de-la-PC>:4321`; si Windows pregunta por el firewall, que permita redes privadas).
3. Capturas en los cuatro anchos y un video corto en celular de: el reloj de los 45 segundos, el estadio 3D y el juego.
4. Resumen de cinco líneas: qué se hizo y qué quedó «a confirmar».
5. **No deployes.** Esperá el ok de Nil.
