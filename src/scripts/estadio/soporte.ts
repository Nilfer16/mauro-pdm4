/** Detección sin cargar Three.js: ¿el navegador tiene WebGL? */
let cache: boolean | null = null;
export function soportaWebGL(): boolean {
  if (cache !== null) return cache;
  try {
    const c = document.createElement('canvas');
    cache = Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    cache = false;
  }
  return cache;
}
