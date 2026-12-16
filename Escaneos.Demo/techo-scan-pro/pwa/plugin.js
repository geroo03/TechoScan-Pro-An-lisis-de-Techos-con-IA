// Plugin de Vite que genera dist/sw.js con la lista de archivos del build (sin dependencias).
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

// Archivos de public/ que no van al service worker (configuración del hosting)
const EXCLUIDOS = new Set(['_redirects', '_headers']);

const listarPublic = (dir, base = dir) =>
  readdirSync(dir).flatMap((n) => {
    const ruta = join(dir, n);
    return statSync(ruta).isDirectory() ? listarPublic(ruta, base) : [relative(base, ruta).split('\\').join('/')];
  });

/**
 * Lista de URLs a instalar: index.html, los archivos del build y los de public/, sin mapas de código
 * ni archivos de configuración del hosting, sin repetidos y ordenada.
 */
export const listaPrecache = (archivosBuild, archivosPublic) =>
  [...new Set([...archivosBuild, ...archivosPublic, 'index.html'])]
    .filter((f) => !f.endsWith('.map') && !EXCLUIDOS.has(f) && f !== 'sw.js')
    .map((f) => `./${f}`) // relativas al sw.js: sirve en / o en /medidor/
    .sort();

/** Versión: cambia si cambia cualquier archivo (los del build traen hash en el nombre). */
export const versionDe = (lista, contenidos) =>
  createHash('sha256').update(lista.join('|')).update(contenidos.join('|')).digest('hex').slice(0, 12);

export const armarSW = (plantilla, version, lista) => {
  if (!plantilla.includes("'__VERSION__'") || !plantilla.includes('= __PRECACHE__;')) {
    throw new Error('pwa/sw.template.js no tiene las marcas de versión y lista de archivos');
  }
  return plantilla
    .replace("'__VERSION__'", `'${version}'`)
    .replace('= __PRECACHE__;', () => `= ${JSON.stringify(lista, null, 2)};`);
};

export default function serviceWorker({ publicDir = 'public' } = {}) {
  return {
    name: 'aquatech-service-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const publicos = listarPublic(publicDir);
      const lista = listaPrecache(Object.keys(bundle), publicos);
      const contenidos = [
        ...publicos.map((f) => readFileSync(join(publicDir, f)).toString('base64')),
        String(bundle['index.html']?.source ?? ''),
      ];
      const plantilla = readFileSync(new URL('./sw.template.js', import.meta.url), 'utf8');
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: armarSW(plantilla, versionDe(lista, contenidos), lista) });
    },
  };
}
