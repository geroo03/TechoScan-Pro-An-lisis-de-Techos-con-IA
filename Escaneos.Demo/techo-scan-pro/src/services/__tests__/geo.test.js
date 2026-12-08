import { describe, expect, it } from 'vitest';
import {
  areaPoligonoM2, esPoligonoValido, latLngsAPoligono, perimetroPoligonoM, poligonoALatLngs,
} from '../geo';

// Centro de Córdoba
const ORIGEN = { lat: -31.4201, lng: -64.1888 };
const RADIO_TIERRA = 6371008.8; // radio medio (m)
const GRADOS = 180 / Math.PI;

// Punto desplazado `este` y `norte` metros desde el origen (aproximación local, alcanza para 20 m)
const desplazar = (este, norte) => ({
  lat: ORIGEN.lat + (norte / RADIO_TIERRA) * GRADOS,
  lng: ORIGEN.lng + (este / (RADIO_TIERRA * Math.cos(ORIGEN.lat / GRADOS))) * GRADOS,
});

// Rectángulo de `ancho` (este-oeste) × `alto` (norte-sur) metros, como lo devuelve Leaflet
const rectangulo = (ancho, alto) => [desplazar(0, 0), desplazar(ancho, 0), desplazar(ancho, alto), desplazar(0, alto)];

const dentroDe = (valor, esperado, tolerancia) => Math.abs(valor - esperado) / esperado <= tolerancia;

describe('latLngsAPoligono', () => {
  it('pasa de [lat, lng] de Leaflet a GeoJSON [lng, lat] cerrado', () => {
    const p = latLngsAPoligono([{ lat: -31, lng: -64 }, { lat: -31, lng: -63.9 }, { lat: -30.9, lng: -63.9 }]);
    expect(p).toEqual({
      type: 'Polygon',
      coordinates: [[[-64, -31], [-63.9, -31], [-63.9, -30.9], [-64, -31]]],
    });
  });

  it('acepta pares [lat, lng] y el formato anidado de L.Polygon#getLatLngs()', () => {
    const pares = [[-31, -64], [-31, -63.9], [-30.9, -63.9]];
    expect(latLngsAPoligono([pares])).toEqual(latLngsAPoligono(pares));
    expect(latLngsAPoligono(pares).coordinates[0][0]).toEqual([-64, -31]);
  });

  it('no duplica el cierre si el anillo ya venía cerrado y saca puntos repetidos', () => {
    const p = latLngsAPoligono([[-31, -64], [-31, -64], [-31, -63.9], [-30.9, -63.9], [-31, -64]]);
    expect(p.coordinates[0]).toHaveLength(4);
  });

  it('devuelve null con menos de 3 vértices o datos inválidos', () => {
    expect(latLngsAPoligono([[-31, -64], [-31, -63.9]])).toBeNull();
    expect(latLngsAPoligono([[-31, -64], [-31, -64], [-31, -64]])).toBeNull();
    expect(latLngsAPoligono([[-31, -64], [NaN, -63.9], [-30.9, -63.9]])).toBeNull();
    expect(latLngsAPoligono(null)).toBeNull();
  });
});

describe('poligonoALatLngs', () => {
  it('vuelve a [lat, lng] sin repetir el primer punto (ida y vuelta)', () => {
    const pares = [[-31, -64], [-31, -63.9], [-30.9, -63.9]];
    expect(poligonoALatLngs(latLngsAPoligono(pares))).toEqual(pares);
  });

  it('polígono inválido → lista vacía', () => {
    expect(poligonoALatLngs(null)).toEqual([]);
    expect(poligonoALatLngs({ type: 'Polygon', coordinates: [[[0, 0], [1, 1]]] })).toEqual([]);
    expect(esPoligonoValido({ type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1], [0, 1]]] })).toBe(false); // sin cerrar
  });
});

describe('área y perímetro geodésicos (criterio de aceptación: ±1%)', () => {
  it('rectángulo de 10 × 10 m en Córdoba → 100 m² y 40 m', () => {
    const p = latLngsAPoligono(rectangulo(10, 10));
    expect(dentroDe(areaPoligonoM2(p), 100, 0.01)).toBe(true);
    expect(dentroDe(perimetroPoligonoM(p), 40, 0.01)).toBe(true);
  });

  it('rectángulo de 20 × 5 m en Córdoba → 100 m² y 50 m de perímetro', () => {
    const p = latLngsAPoligono(rectangulo(20, 5));
    expect(dentroDe(areaPoligonoM2(p), 100, 0.01)).toBe(true);
    expect(dentroDe(perimetroPoligonoM(p), 50, 0.01)).toBe(true);
  });

  it('el sentido del dibujo no cambia el área', () => {
    const horario = latLngsAPoligono(rectangulo(20, 5));
    const antihorario = latLngsAPoligono([...rectangulo(20, 5)].reverse());
    expect(areaPoligonoM2(antihorario)).toBeCloseTo(areaPoligonoM2(horario), 6);
  });

  it('polígono inválido → 0', () => {
    expect(areaPoligonoM2(null)).toBe(0);
    expect(perimetroPoligonoM(undefined)).toBe(0);
  });
});
