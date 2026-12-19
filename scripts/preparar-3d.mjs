// Prepara las texturas de la escena 3D en public/3d/ a partir de src/assets.
// Uso: npm run preparar-3d (correr de nuevo si cambian las imágenes fuente).
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = (p) => path.join(raiz, 'src', 'assets', p);
const out = path.join(raiz, 'public', '3d');
await mkdir(out, { recursive: true });

const trabajos = [
  // Fondo del estadio: desenfocado (profundidad de campo) y oscurecido, va lejos detrás del ring.
  // Calidad alta: con 72 la compresión hacía «bloques» en el desenfoque y se veía pixelado en el celular.
  sharp(src('escenas/ring-estadio.jpg')).resize(1024).blur(7).modulate({ brightness: 0.85 })
    .jpeg({ quality: 92, mozjpeg: true, chromaSubsampling: '4:4:4' }).toFile(path.join(out, 'estadio-fondo.jpg')),
  // Versión nítida para el respaldo sin WebGL (se usa también en la noche).
  sharp(src('escenas/ring-estadio.jpg')).resize(1600, null, { withoutEnlargement: true })
    .jpeg({ quality: 78, mozjpeg: true }).toFile(path.join(out, 'estadio.jpg')),
  // Mauro con guantes, recortado, para el plano parado en el ring. Resolución completa del recorte (765×1024):
  // en el encuadre final ocupa casi media pantalla del celular y con 612 px se veía pixelado.
  sharp(src('hero/mauro-guantes-recorte.png'))
    .webp({ quality: 92, alphaQuality: 100, smartSubsample: true }).toFile(path.join(out, 'mauro-guantes.webp')),
  // Mauro levantando el cinturón (final del estadio, 864×1152). Editada con IA a partir de una foto real; cinturón genérico.
  sharp(src('fotos/mauro-cinturon-recorte.png'))
    .webp({ quality: 90, alphaQuality: 100, smartSubsample: true }).toFile(path.join(out, 'mauro-cinturon.webp')),
];
for (const r of await Promise.all(trabajos)) console.log(`${r.width}×${r.height}`, Math.round(r.size / 1024) + ' KB');
