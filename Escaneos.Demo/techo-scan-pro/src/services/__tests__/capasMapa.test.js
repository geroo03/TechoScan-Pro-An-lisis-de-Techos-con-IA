import { describe, expect, it } from 'vitest';
import { capaSegunUbicacion, capasBase, dentroGranCordoba } from '../capasMapa';

describe('capasBase', () => {
  it('sin clave de Esri hay solo IDECOR y OpenStreetMap', () => {
    expect(capasBase('').map((c) => c.id)).toEqual(['idecor', 'osm']);
    expect(capasBase(undefined).map((c) => c.id)).toEqual(['idecor', 'osm']);
  });
  it('con clave suma Esri con el token en la URL y su atribución', () => {
    const esri = capasBase('abc 123').find((c) => c.id === 'esri');
    expect(esri.url).toContain('token=abc%20123');
    expect(esri.url).toContain('{z}/{y}/{x}');
    expect(esri.atribucion).toContain('Powered by Esri');
  });
  it('todas las capas tienen atribución', () => {
    capasBase('x').forEach((c) => expect(c.atribucion.length).toBeGreaterThan(10));
  });
});

describe('capaSegunUbicacion', () => {
  it('en el centro de Córdoba arranca con la ortofoto IDECOR', () => {
    expect(dentroGranCordoba(-31.4201, -64.1888)).toBe(true);
    expect(capaSegunUbicacion(-31.4201, -64.1888, true)).toBe('idecor');
  });
  it('fuera del Gran Córdoba (Río Cuarto) usa Esri si hay clave, si no calles', () => {
    expect(dentroGranCordoba(-33.123, -64.349)).toBe(false);
    expect(capaSegunUbicacion(-33.123, -64.349, true)).toBe('esri');
    expect(capaSegunUbicacion(-33.123, -64.349, false)).toBe('osm');
  });
});
