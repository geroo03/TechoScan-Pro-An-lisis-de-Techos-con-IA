import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { armarSW, listaPrecache, versionDe } from '../../../pwa/plugin.js';

describe('service worker (build)', () => {
  it('lista de archivos: con index.html, sin mapas de código ni config del hosting', () => {
    expect(listaPrecache(['assets/a.js', 'assets/a.js.map', 'index.html'], ['_redirects', '_headers', 'icons/i.png', 'logo.png']))
      .toEqual(['./assets/a.js', './icons/i.png', './index.html', './logo.png']);
  });

  it('la versión cambia si cambia un archivo', () => {
    const l = ['/a'];
    expect(versionDe(l, ['x'])).toBe(versionDe(l, ['x']));
    expect(versionDe(l, ['x'])).not.toBe(versionDe(l, ['y']));
  });

  it('arma el sw.js reemplazando solo las marcas del código', () => {
    const plantilla = readFileSync(new URL('../../../pwa/sw.template.js', import.meta.url), 'utf8');
    const sw = armarSW(plantilla, 'abc123', ['/index.html']);
    expect(sw).toContain("const VERSION = 'abc123';");
    expect(sw).toContain('const PRECACHE = [\n  "/index.html"\n];');
    expect(() => new Function(sw)).not.toThrow(); // sintaxis válida
    expect(() => armarSW('sin marcas', 'v', [])).toThrow();
  });
});
