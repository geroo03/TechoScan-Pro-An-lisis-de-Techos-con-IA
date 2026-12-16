import { describe, expect, it } from 'vitest';
import { medidasReducidas } from '../imagenes';

describe('medidasReducidas', () => {
  it('achica respetando la proporción', () => {
    expect(medidasReducidas(4000, 3000)).toEqual({ ancho: 1600, alto: 1200 });
    expect(medidasReducidas(3000, 4000)).toEqual({ ancho: 1200, alto: 1600 });
  });
  it('no agranda fotos chicas', () => {
    expect(medidasReducidas(800, 600)).toEqual({ ancho: 800, alto: 600 });
  });
});
