import { describe, expect, it } from 'vitest';
import { nuevoSector, sectorManual, validarSector } from '../medicion';
import {
  COLOR_EXCLUIDO, COLORES_SECTOR, actualizarDibujo, agregarDibujo, aModoManual, colorSector, conPoligono, esperaDibujo,
} from '../sectoresDibujo';

const POLIGONO = { type: 'Polygon', coordinates: [[[-64.19, -31.42], [-64.189, -31.42], [-64.189, -31.419], [-64.19, -31.42]]] };
const MEDIDAS = { areaM2: 87.5, perimetroM: 38.2 };
const crear = (n) => nuevoSector(n, { id: `nuevo-${n}` });

describe('colorSector', () => {
  it('mismo color por posición, gris si no entra en el trabajo', () => {
    expect(colorSector(0)).toBe(COLORES_SECTOR[0]);
    expect(colorSector(COLORES_SECTOR.length)).toBe(COLORES_SECTOR[0]);
    expect(colorSector(2, false)).toBe(COLOR_EXCLUIDO);
  });
});

describe('esperaDibujo', () => {
  it('el sector inicial de 10 × 10 sin tocar espera dibujo', () => {
    expect(esperaDibujo(sectorManual({ largo: 10, ancho: 10 }))).toBe(true);
  });
  it('un sector con medidas cargadas a mano o con dibujo no', () => {
    expect(esperaDibujo({ ...sectorManual({ largo: 8, ancho: 5 }), medidasEditadas: true })).toBe(false);
    expect(esperaDibujo({ ...nuevoSector(1), poligono: POLIGONO, areaPlantaM2: 50 })).toBe(false);
  });
  it('un sector sin área espera dibujo aunque se hayan tocado las medidas', () => {
    expect(esperaDibujo({ ...nuevoSector(1), areaPlantaM2: NaN, medidasEditadas: true })).toBe(true);
  });
});

describe('conPoligono', () => {
  it('toma el área y el perímetro del dibujo y borra largo × ancho', () => {
    const s = conPoligono(sectorManual({ largo: 10, ancho: 10 }), POLIGONO, MEDIDAS);
    expect(s.poligono).toBe(POLIGONO);
    expect(s.areaPlantaM2).toBe(87.5);
    expect(s.perimetroConParapetoM).toBe(38.2);
    expect(s.manual).toBeUndefined();
    expect(validarSector(s)).toEqual([]);
  });
  it('respeta el largo con parapeto editado a mano', () => {
    const s = conPoligono({ ...nuevoSector(1), perimetroConParapetoM: 12, parapetoEditado: true }, POLIGONO, MEDIDAS);
    expect(s.perimetroConParapetoM).toBe(12);
    expect(s.areaPlantaM2).toBe(87.5);
  });
});

describe('agregarDibujo', () => {
  it('el primer dibujo usa el sector inicial en lugar de crear otro', () => {
    const inicial = sectorManual({ largo: 10, ancho: 10, id: 'a' });
    const { sectores, id } = agregarDibujo([inicial], POLIGONO, MEDIDAS, crear);
    expect(sectores).toHaveLength(1);
    expect(id).toBe('a');
    expect(sectores[0].areaPlantaM2).toBe(87.5);
  });
  it('si todos tienen área cargada, crea un sector nuevo al final', () => {
    const cargado = { ...sectorManual({ largo: 8, ancho: 5, id: 'a' }), medidasEditadas: true };
    const { sectores, id } = agregarDibujo([cargado], POLIGONO, MEDIDAS, crear);
    expect(sectores).toHaveLength(2);
    expect(id).toBe('nuevo-2');
    expect(sectores[0]).toBe(cargado);
    expect(sectores[1].poligono).toBe(POLIGONO);
  });
});

describe('actualizarDibujo y aModoManual', () => {
  it('editar vértices cambia área y perímetro solo de ese sector', () => {
    const lista = [
      conPoligono(nuevoSector(1, { id: 'a' }), POLIGONO, MEDIDAS),
      conPoligono(nuevoSector(2, { id: 'b' }), POLIGONO, MEDIDAS),
    ];
    const nuevo = actualizarDibujo(lista, 'b', POLIGONO, { areaM2: 120, perimetroM: 44 });
    expect(nuevo[0]).toBe(lista[0]);
    expect(nuevo[1].areaPlantaM2).toBe(120);
    expect(nuevo[1].perimetroConParapetoM).toBe(44);
  });
  it('pasar a modo manual borra el polígono, no el sector, y pide largo × ancho', () => {
    const s = aModoManual(conPoligono(nuevoSector(1, { id: 'a', nombre: 'Losa' }), POLIGONO, MEDIDAS));
    expect(s.id).toBe('a');
    expect(s.nombre).toBe('Losa');
    expect(s.poligono).toBeNull();
    expect(s.perimetroConParapetoM).toBe(38.2);
    expect(validarSector(s).some((e) => e.includes('largo y ancho'))).toBe(true);
  });
});
