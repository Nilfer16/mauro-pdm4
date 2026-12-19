// Arma /antes: la página como estaba antes de la pelea (build del commit «Versión antes de la pelea», tag antes-de-la-pelea).
// Copia ese build a public/antes, cambia las rutas absolutas (/_astro/, /3d/) para que anden desde /antes,
// le pone noindex y una barra fija arriba: «Esta era la página antes de la pelea · Ver cómo quedó →».
// Uso: node scripts/armar-antes.mjs <carpeta-del-build-viejo>   (por defecto ../build-antes)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const origen = path.resolve(raiz, process.argv[2] ?? '../build-antes');
const destino = path.join(raiz, 'public', 'antes');
if (!fs.existsSync(path.join(origen, 'index.html'))) throw new Error(`No hay build en ${origen}`);

fs.rmSync(destino, { recursive: true, force: true });
// Sin sitemap, robots ni og.png: /antes no se indexa y comparte la OG de la página nueva.
const fuera = new Set(['sitemap-0.xml', 'sitemap-index.xml', 'robots.txt', 'og.png']);
fs.cpSync(origen, destino, { recursive: true, filter: (p) => !fuera.has(path.basename(p)) });

const rutas = (t) => t.replaceAll('/_astro/', '/antes/_astro/').replaceAll('"/3d/', '"/antes/3d/').replaceAll("'/3d/", "'/antes/3d/").replaceAll('`/3d/', '`/antes/3d/');
const recorrer = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) recorrer(p);
    else if (/\.(html|js|css|mjs)$/.test(e.name)) fs.writeFileSync(p, rutas(fs.readFileSync(p, 'utf8')));
  }
};
recorrer(destino);

const barra = `<style>
  .antes-barra { position: fixed; inset: 0 0 auto; z-index: 1000; display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 4px 12px;
    min-height: 44px; padding: calc(6px + env(safe-area-inset-top)) 14px 6px; background: #ff2b3a; color: #000;
    font: 800 15px/1.2 'Libre Franklin', system-ui, sans-serif; text-align: center; }
  .antes-barra a { color: #000; text-decoration: underline; text-underline-offset: 3px; white-space: nowrap; }
  .nav { top: 44px !important; }
  body { padding-top: 0; }
</style>
<div class="antes-barra" role="region" aria-label="Versión vieja"><span>Esta era la página antes de la pelea</span> <span aria-hidden="true">·</span> <a href="/">Ver cómo quedó →</a></div>`;

const indice = path.join(destino, 'index.html');
let html = fs.readFileSync(indice, 'utf8');
html = html.replace(/<meta name="robots"[^>]*>/g, '');
html = html.replace('<head>', '<head><meta name="robots" content="noindex, nofollow">');
html = html.replace(/<title>[^<]*<\/title>/, '<title>Antes de la pelea · Mauro Stendel vs Momo</title>');
html = html.replace(/(<body[^>]*>)/, `$1${barra}`);
fs.writeFileSync(indice, html);

const pesa = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((s, e) => s + (e.isDirectory() ? pesa(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0);
console.log(`/antes listo: ${path.relative(raiz, destino)} (${(pesa(destino) / 1e6).toFixed(1)} MB)`);
