// Solo para la copia de GitHub Pages (BASE_PATH=/mauro-pdm4/): /antes es un build viejo con rutas fijas
// (/antes/_astro/, /antes/3d/ y el link «Ver cómo quedó» a /). Después de `astro build`, las pasa a la ruta base.
// En Vercel (base «/») no hace nada.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const base = process.env.BASE_PATH || '/';
if (base === '/') process.exit(0);
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const antes = path.join(raiz, 'dist', 'antes');

const recorrer = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) recorrer(p);
    else if (/\.(html|js|css|mjs)$/.test(e.name)) {
      let t = fs.readFileSync(p, 'utf8');
      t = t.replaceAll('/antes/', `${base}antes/`);
      if (e.name === 'index.html') t = t.replace('<a href="/">Ver cómo quedó', `<a href="${base}">Ver cómo quedó`).replace('href="/favicon.svg"', `href="${base}antes/favicon.svg"`);
      fs.writeFileSync(p, t);
    }
  }
};
recorrer(antes);
console.log(`/antes ajustado a ${base}antes/`);
