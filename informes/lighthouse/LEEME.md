# Informes de Lighthouse (móvil) · v3

Medidos el 18/11/2026 (v4, arreglos de celular) sobre `npm run build` + `npm run preview` (http://localhost:4321), con Lighthouse 13.6.0,
`--form-factor=mobile` (throttling simulado por defecto), en Microsoft Edge headless.

| Informe | Performance | Accesibilidad | Buenas prácticas | SEO |
|---|---|---|---|---|
| `publicada-noindex` (lo que se publica hoy) | 96 | 100 | 100 | 69 |
| `seo-activado` (`SEO_INDEXABLE = true` + `robots.txt` con `Allow: /`) | 96 | 100 | 100 | 100 |

Objetivos del brief: Performance ≥ 85, Accesibilidad ≥ 95, Buenas prácticas y SEO = 100 (el SEO, con el interruptor activado).

## Por qué Performance da bien con una escena 3D

Three.js (~540 KB) **no se descarga en la carga inicial**: se pide con `import()` recién cuando la sección del estadio
está cerca *y* la persona empezó a scrollear (ver `src/scripts/estadio/index.ts`). Lighthouse no scrollea, así que mide
la página sin 3D, que es lo que ve cualquier visitante en el primer segundo. El hero (texto, foto y pincel) no usa WebGL.

Dos arreglos que importaron para el CLS (de 0,79 a 0,007):
- La grilla del hero usa `minmax(0, 1fr)`: la pregunta con `nowrap`, en la fuente de reserva, ensanchaba la columna y
  corría la figura cuando cargaba la fuente real.
- La marquesina de fondo «STENDEL / MAURITO» queda oculta (`visibility: hidden`) hasta `document.fonts.ready`.

## Por qué la versión publicada da 69 en SEO

Es a propósito: es una demo no oficial que Mauro todavía no aprobó, así que no queremos que Google la indexe.
`SEO_INDEXABLE = false` en `src/data/site.ts` pone `noindex, nofollow` y `public/robots.txt` bloquea todo.
La única auditoría que falla es `is-crawlable` («la página está bloqueada para indexación»). Con el interruptor activado da 100.

## Cómo repetir la medición

```bash
npm run build
npm run preview
# en otra terminal (en Windows, CHROME_PATH puede apuntar a Edge):
npx lighthouse@13.6.0 http://localhost:4321 --form-factor=mobile --output=html --output=json --output-path=informes/lighthouse/publicada-noindex
```
