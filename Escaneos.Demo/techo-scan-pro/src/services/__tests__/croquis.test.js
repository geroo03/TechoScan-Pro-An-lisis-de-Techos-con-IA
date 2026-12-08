import { describe, expect, it } from 'vitest';
import {
  aLienzo, anilloLatLng, atribucionTexto, centroAnillo, encuadre, largoEscala, metrosPorPixel, proyectar,
  teselasDelEncuadre, urlTesela,
} from '../croquis';

// Cuadrado de ~20 × 20 m en el centro de Córdoba (GeoJSON: [lng, lat])
const poligono = {
  type: 'Polygon',
  coordinates: [[[-64.1888, -31.4201], [-64.18859, -31.4201], [-64.18859, -31.42028], [-64.1888, -31.42028], [-64.1888, -31.4201]]],
};

describe('croquis: geometría', () => {
  it('proyección Web Mercator', () => {
    expect(proyectar(0, 0, 0)).toEqual({ x: 128, y: 128 });
    const p = proyectar(-31.4201, -64.1888, 19);
    // Misma cuenta con la fórmula estándar de teselas (asinh)
    const n = 2 ** 19;
    const lat = (-31.4201 * Math.PI) / 180;
    expect(Math.floor(p.x / 256)).toBe(Math.floor(((-64.1888 + 180) / 360) * n));
    expect(Math.floor(p.y / 256)).toBe(Math.floor(((1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2) * n));
    expect([Math.floor(p.x / 256), Math.floor(p.y / 256)]).toEqual([168662, 310385]);
  });

  it('metros por píxel', () => {
    expect(metrosPorPixel(0, 0)).toBeCloseTo(156543.03, 1);
    expect(metrosPorPixel(-31.42, 19)).toBeCloseTo(0.255, 3);
  });

  it('anillo sin el punto de cierre y en [lat, lng]', () => {
    expect(anilloLatLng(poligono)).toEqual([[-31.4201, -64.1888], [-31.4201, -64.18859], [-31.42028, -64.18859], [-31.42028, -64.1888]]);
    expect(anilloLatLng(null)).toBeNull();
  });

  it('encuadre: el zoom más alto en que entra todo, centrado', () => {
    const enc = encuadre([anilloLatLng(poligono)], 1600, 1000);
    expect(enc.z).toBe(21); // tope: más cerca la foto se ve borrosa
    const puntos = anilloLatLng(poligono).map(([lat, lng]) => aLienzo(lat, lng, enc));
    const c = centroAnillo(puntos);
    expect(c.x).toBeCloseTo(800, 0);
    expect(c.y).toBeCloseTo(500, 0);
    puntos.forEach((p) => {
      expect(p.x).toBeGreaterThanOrEqual(60);
      expect(p.x).toBeLessThanOrEqual(1540);
    });
    expect(encuadre([], 100, 100)).toBeNull();
  });

  it('encuadre baja el zoom si los sectores no entran', () => {
    const grande = [[-31.40, -64.20], [-31.44, -64.17]];
    const enc = encuadre([grande], 1600, 1000);
    expect(enc.z).toBeLessThan(16);
    expect(Number.isInteger(enc.z)).toBe(false); // fraccionario: ocupa todo el lienzo
    const a = aLienzo(-31.40, -64.20, enc);
    const b = aLienzo(-31.44, -64.17, enc);
    expect(a.x).toBeGreaterThanOrEqual(60);
    expect(b.y).toBeLessThanOrEqual(940);
  });

  it('teselas que cubren el lienzo', () => {
    const enc = { z: 3, origen: { x: 100, y: 0 }, ancho: 300, alto: 256 };
    expect(teselasDelEncuadre(enc).map(({ x, y, dx }) => [x, y, dx])).toEqual([[0, 0, -100], [1, 0, 156]]);
    expect(urlTesela('https://t/{z}/{x}/{y}.png', { x: 1, y: 2, z: 3 })).toBe('https://t/3/1/2.png');
  });

  it('largo de la barra de escala', () => {
    expect(largoEscala(37)).toBe(20);
    expect(largoEscala(12)).toBe(10);
    expect(largoEscala(5.5)).toBe(5);
    expect(largoEscala(0)).toBeNull();
  });

  it('atribución sin HTML', () => {
    expect(atribucionTexto('Ortofoto 2021: <a href="x">IDECOR</a> – Gobierno de Córdoba (CC BY-SA 4.0)'))
      .toBe('Ortofoto 2021: IDECOR – Gobierno de Córdoba (CC BY-SA 4.0)');
    expect(atribucionTexto('&copy; <a>colaboradores de OpenStreetMap</a>')).toBe('© colaboradores de OpenStreetMap');
  });
});
