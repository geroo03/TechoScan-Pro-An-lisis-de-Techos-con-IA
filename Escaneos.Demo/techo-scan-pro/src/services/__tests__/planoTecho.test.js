import { describe, expect, it } from 'vitest';
import { areaConSigno, distanciaBorde, formasPlano, puntoInterior } from '../planoTecho';
import { nuevoSector, sectorManual } from '../medicion';

// Cuadrado de ~20 × 20 m en el centro de Córdoba (GeoJSON: [lng, lat])
const poligono = {
  type: 'Polygon',
  coordinates: [[[-64.1888, -31.4201], [-64.18859, -31.4201], [-64.18859, -31.42028], [-64.1888, -31.42028], [-64.1888, -31.4201]]],
};

describe('plano del techo: formas', () => {
  it('sector dibujado: lados en metros y m² con margen redondeados', () => {
    const [f] = formasPlano([nuevoSector(1, { poligono, areaPlantaM2: 400, perimetroConParapetoM: 80 })], 0.2);
    expect(f.dibujado).toBe(true);
    expect(f.lados).toHaveLength(4);
    f.lados.forEach((l) => {
      expect(l).toBeGreaterThan(19);
      expect(l).toBeLessThan(21);
    });
    expect(f.parapeto).toBe(true);
    expect(f.m2).toBe(Math.ceil(((400 / Math.cos((2 * Math.PI) / 180) + 80 * 0.3) * 1.2) * 2) / 2);
  });

  it('sector a mano: rectángulo a la derecha del dibujado, con su largo y ancho', () => {
    const formas = formasPlano([
      nuevoSector(1, { poligono, areaPlantaM2: 400 }),
      sectorManual({ largo: 10, ancho: 5, n: 2, nombre: 'Terraza' }),
    ]);
    const [dib, man] = formas;
    expect(man.dibujado).toBe(false);
    expect(man.nombre).toBe('Terraza');
    expect(man.lados.map((l) => Math.round(l))).toEqual([10, 5, 10, 5]);
    expect(Math.min(...man.puntos.map((p) => p[0]))).toBeGreaterThan(Math.max(...dib.puntos.map((p) => p[0])) + 3);
  });

  it('sin medidas no hay formas; los no incluidos se marcan', () => {
    expect(formasPlano([nuevoSector(1)])).toEqual([]);
    const [f] = formasPlano([sectorManual({ largo: 4, ancho: 3, incluido: false })]);
    expect(f.incluido).toBe(false);
  });
});

describe('plano del techo: geometría de las etiquetas', () => {
  const ele = [[0, 0], [100, 0], [100, 40], [40, 40], [40, 100], [0, 100]];
  it('punto interior de una L: adentro y lejos de la esquina de adentro', () => {
    const p = puntoInterior(ele);
    expect(distanciaBorde(ele, p)).toBeGreaterThan(15);
    expect(Math.hypot(p[0] - 40, p[1] - 40)).toBeGreaterThan(15);
  });
  it('distancia negativa afuera y sentido del anillo', () => {
    expect(distanciaBorde(ele, [80, 80])).toBeLessThan(0);
    expect(areaConSigno(ele)).toBeGreaterThan(0);
  });
});
