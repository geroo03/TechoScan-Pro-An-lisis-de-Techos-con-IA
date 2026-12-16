import { describe, expect, it } from 'vitest';
import {
  BABETA_POR_DEFECTO, INCLINACION_POR_DEFECTO, LIMITES, MARGEN_POR_DEFECTO,
  areaBabeta, areaReal, avisosSector, m2Sector, m2Total, nuevoSector, redondearParaMostrar,
  resumenSector, sectorManual, validarSector,
} from '../medicion';

// Ejemplo completo de docs/aquatech/03-especificacion-medidor.md
const ejemplo = (extra = {}) => ({
  ...nuevoSector(1),
  areaPlantaM2: 100,
  inclinacionGrados: 2,
  perimetroConParapetoM: 40,
  altoBabetaM: 0.3,
  ...extra,
});

const AVISO_PENDIENTE = 'En techos inclinados verificá la pendiente en obra: un error de 5° cambia mucho los m².';

describe('constantes', () => {
  it('tienen los valores de la especificación', () => {
    expect(MARGEN_POR_DEFECTO).toBe(0.2);
    expect(BABETA_POR_DEFECTO).toBe(0.3);
    expect(INCLINACION_POR_DEFECTO).toBe(2);
    expect(LIMITES).toEqual({ inclinacionMin: 0, inclinacionMax: 60, babetaMin: 0, babetaMax: 1.5 });
  });
});

describe('areaReal: tabla de inclinaciones (extra sobre planta, 1 decimal)', () => {
  const extraPorcentaje = (grados) => Number(((areaReal(100, grados) / 100 - 1) * 100).toFixed(1));

  it.each([
    { grados: 2, extra: 0.1 },
    { grados: 10, extra: 1.5 },
    { grados: 20, extra: 6.4 },
    { grados: 30, extra: 15.5 },
    { grados: 35, extra: 22.1 },
    { grados: 45, extra: 41.4 },
  ])('$grados° suma $extra% sobre la planta', ({ grados, extra }) => {
    expect(extraPorcentaje(grados)).toBe(extra);
  });

  it('a 0° el área real es igual a la de planta', () => {
    expect(areaReal(100, 0)).toBe(100);
  });
});

describe('areaBabeta', () => {
  it('multiplica el perímetro con parapeto por el alto de babeta', () => {
    expect(areaBabeta(40, 0.3)).toBeCloseTo(12, 10);
    expect(areaBabeta(0, 0.3)).toBe(0);
  });
});

describe('ejemplo completo: 10 × 10 m, 2°, parapeto 40 m, babeta 0,30, margen 20%', () => {
  it('da 134,47 m² y se muestra 134,5', () => {
    const m2 = m2Sector(ejemplo(), 0.2);
    expect(m2).toBeCloseTo(134.47, 2);
    expect(redondearParaMostrar(m2)).toBe(134.5);
  });

  it('usa el margen de 20% por defecto', () => {
    expect(m2Sector(ejemplo())).toBe(m2Sector(ejemplo(), 0.2));
  });

  it('el resumen muestra cada columna sin redondear', () => {
    const r = resumenSector(ejemplo(), 0.2);
    expect(r.areaPlanta).toBe(100);
    expect(r.areaReal).toBeCloseTo(100.06, 2);
    expect(r.areaBabeta).toBeCloseTo(12, 10);
    expect(r.m2ConMargen).toBeCloseTo(134.47, 2);
    expect(r.errores).toEqual([]);
    expect(r.avisos).toEqual([]);
  });

  it('con margen 0 no agrega nada', () => {
    expect(m2Sector(ejemplo(), 0)).toBeCloseTo(112.06, 2);
  });
});

describe('m2Total', () => {
  it('suma solo los sectores incluidos', () => {
    const a = ejemplo({ id: 'a' });
    const b = ejemplo({ id: 'b', areaPlantaM2: 50, perimetroConParapetoM: 0 });
    const fuera = ejemplo({ id: 'c', incluido: false, areaPlantaM2: 1000 });
    expect(m2Total([a, b, fuera], 0.2)).toBeCloseTo(m2Sector(a, 0.2) + m2Sector(b, 0.2), 10);
  });

  it('un sector excluido no suma aunque sea válido', () => {
    expect(m2Total([ejemplo({ incluido: false })], 0.2)).toBe(0);
  });

  it('solo cuenta incluido === true (no valores "parecidos")', () => {
    expect(m2Total([ejemplo({ incluido: 'si' }), ejemplo({ incluido: undefined })], 0.2)).toBe(0);
  });

  it('ignora los sectores con errores en vez de devolver NaN', () => {
    const malo = ejemplo({ inclinacionGrados: 70 });
    const total = m2Total([ejemplo(), malo], 0.2);
    expect(Number.isNaN(total)).toBe(false);
    expect(total).toBeCloseTo(134.47, 2);
    expect(m2Sector(malo, 0.2)).toBeNull();
    expect(resumenSector(malo, 0.2).errores).toHaveLength(1);
  });

  it('sin sectores da 0', () => {
    expect(m2Total([], 0.2)).toBe(0);
    expect(m2Total()).toBe(0);
  });

  it('con un margen inválido no hay total', () => {
    expect(m2Total([ejemplo()], -0.1)).toBeNull();
    expect(m2Total([ejemplo()], NaN)).toBeNull();
    expect(m2Sector(ejemplo(), '0.2')).toBeNull();
  });
});

describe('validarSector', () => {
  it('un sector válido no tiene errores', () => {
    expect(validarSector(ejemplo())).toEqual([]);
  });

  it('inclinación: 0 y 60 valen, 60,1 y negativos no', () => {
    expect(validarSector(ejemplo({ inclinacionGrados: 0 }))).toEqual([]);
    expect(validarSector(ejemplo({ inclinacionGrados: 60 }))).toEqual([]);
    expect(validarSector(ejemplo({ inclinacionGrados: 60.1 }))).toEqual(['La inclinación tiene que ser un número entre 0° y 60°.']);
    expect(validarSector(ejemplo({ inclinacionGrados: -1 }))).toHaveLength(1);
  });

  it('alto de babeta: 0 y 1,5 valen, 1,6 no', () => {
    expect(validarSector(ejemplo({ altoBabetaM: 0 }))).toEqual([]);
    expect(validarSector(ejemplo({ altoBabetaM: 1.5 }))).toEqual([]);
    expect(validarSector(ejemplo({ altoBabetaM: 1.6 }))).toEqual(['El alto de babeta tiene que ser un número entre 0 y 1,5 m.']);
  });

  it('área: 0 no vale, tiene que ser mayor a 0', () => {
    expect(validarSector(ejemplo({ areaPlantaM2: 0 }))).toEqual([
      'El área en planta tiene que ser mayor a 0 m². Dibujá el sector o cargá largo y ancho.',
    ]);
    expect(validarSector(ejemplo({ areaPlantaM2: 0.01 }))).toEqual([]);
  });

  it('perímetro con parapeto: 0 vale, negativo no', () => {
    expect(validarSector(ejemplo({ perimetroConParapetoM: 0 }))).toEqual([]);
    expect(validarSector(ejemplo({ perimetroConParapetoM: -1 }))).toEqual([
      'El perímetro con parapeto tiene que ser un número mayor o igual a 0 m (0 si no hay parapeto).',
    ]);
  });

  it('valores vacíos o que no son números son errores', () => {
    const vacio = { inclinacionGrados: undefined, altoBabetaM: '0.3', areaPlantaM2: NaN, perimetroConParapetoM: null };
    expect(validarSector(vacio)).toHaveLength(4);
    expect(validarSector(undefined)).toHaveLength(4);
  });

  it('con errores, el resumen deja los cálculos en null y lista los errores', () => {
    const r = resumenSector(ejemplo({ altoBabetaM: 2, areaPlantaM2: 0 }), 0.2);
    expect(r).toMatchObject({ areaPlanta: 0, areaReal: null, areaBabeta: null, m2ConMargen: null });
    expect(r.errores).toHaveLength(2);
  });

  it('con un margen inválido, el resumen lo marca como error', () => {
    const r = resumenSector(ejemplo(), -1);
    expect(r.m2ConMargen).toBeNull();
    expect(r.errores).toEqual(['El margen tiene que ser un número mayor o igual a 0.']);
  });
});

describe('avisosSector: medida de control', () => {
  const conControl = (esperadaM, medidaM) => ejemplo({ medidaControl: { esperadaM, medidaM } });

  it('justo en 5% no avisa', () => {
    expect(avisosSector(conControl(10, 10.5))).toEqual([]);
    expect(avisosSector(conControl(10, 9.5))).toEqual([]);
    expect(avisosSector(conControl(7, 7.35))).toEqual([]); // 5% con resto de coma flotante
  });

  it('en 5,1% avisa con un decimal (no "5%", que parece no pasar el umbral)', () => {
    expect(avisosSector(conControl(10, 10.51))).toEqual([
      'El dibujo difiere 5,1% de lo medido. Revisá el contorno o usá modo manual.',
    ]);
    expect(avisosSector(conControl(10, 9.49))).toHaveLength(1);
  });

  it('redondea el porcentaje', () => {
    expect(avisosSector(conControl(10, 11.26))[0]).toBe(
      'El dibujo difiere 13% de lo medido. Revisá el contorno o usá modo manual.',
    );
  });

  it('sin medida de control o con datos inválidos no avisa', () => {
    expect(avisosSector(ejemplo())).toEqual([]);
    expect(avisosSector(conControl(0, 5))).toEqual([]);
    expect(avisosSector(conControl(10, undefined))).toEqual([]);
  });

  it('los avisos no bloquean el cálculo', () => {
    const r = resumenSector(conControl(10, 12), 0.2);
    expect(r.avisos).toHaveLength(1);
    expect(r.errores).toEqual([]);
    expect(r.m2ConMargen).toBeCloseTo(134.47, 2);
  });
});

describe('avisosSector: pendiente', () => {
  it('en 30° no avisa, en 30,1° sí', () => {
    expect(avisosSector(ejemplo({ inclinacionGrados: 30 }))).toEqual([]);
    expect(avisosSector(ejemplo({ inclinacionGrados: 30.1 }))).toEqual([AVISO_PENDIENTE]);
  });

  it('puede haber los dos avisos juntos', () => {
    const s = ejemplo({ inclinacionGrados: 45, medidaControl: { esperadaM: 10, medidaM: 12 } });
    expect(avisosSector(s)).toEqual([
      'El dibujo difiere 20% de lo medido. Revisá el contorno o usá modo manual.',
      AVISO_PENDIENTE,
    ]);
  });
});

describe('redondearParaMostrar', () => {
  it('redondea hacia arriba a 0,5 m²', () => {
    expect(redondearParaMostrar(134.47)).toBe(134.5);
    expect(redondearParaMostrar(134.5)).toBe(134.5);
    expect(redondearParaMostrar(134.51)).toBe(135);
    expect(redondearParaMostrar(100.01)).toBe(100.5);
    expect(redondearParaMostrar(100)).toBe(100);
    expect(redondearParaMostrar(0)).toBe(0);
  });

  it('no sube por restos de coma flotante', () => {
    expect(redondearParaMostrar(100.0000000000001)).toBe(100);
  });

  it('sin valor devuelve null', () => {
    expect(redondearParaMostrar(null)).toBeNull();
    expect(redondearParaMostrar(NaN)).toBeNull();
  });
});

describe('nuevoSector', () => {
  it('trae los valores por defecto de la especificación', () => {
    expect(nuevoSector(3)).toEqual({
      id: 'sector-3',
      nombre: 'Sector 3',
      incluido: true,
      poligono: null,
      areaPlantaM2: 0,
      inclinacionGrados: 2,
      perimetroConParapetoM: 0,
      altoBabetaM: 0.3,
      fotos: [],
    });
  });

  it('sin área todavía no es válido (falta dibujar o cargar medidas)', () => {
    expect(validarSector(nuevoSector(1))).toHaveLength(1);
  });

  it('acepta un id y otros campos propios', () => {
    expect(nuevoSector(2, { id: 'abc', nombre: 'Sector 2 - Losa principal' })).toMatchObject({
      id: 'abc', nombre: 'Sector 2 - Losa principal', inclinacionGrados: 2,
    });
  });
});

describe('sectorManual (sin señal)', () => {
  it('área = largo × ancho y perímetro del rectángulo por defecto', () => {
    const s = sectorManual({ largo: 10, ancho: 10 });
    expect(s).toMatchObject({
      poligono: null,
      areaPlantaM2: 100,
      perimetroConParapetoM: 40,
      inclinacionGrados: 2,
      altoBabetaM: 0.3,
      incluido: true,
      manual: { largoM: 10, anchoM: 10 },
    });
    expect(redondearParaMostrar(m2Sector(s, 0.2))).toBe(134.5);
  });

  it('respeta el perímetro con parapeto que se cargue (incluido 0)', () => {
    expect(sectorManual({ largo: 8, ancho: 5, perimetroConParapetoM: 13 }).perimetroConParapetoM).toBe(13);
    expect(sectorManual({ largo: 8, ancho: 5, perimetroConParapetoM: 0 }).perimetroConParapetoM).toBe(0);
    expect(sectorManual({ largo: 8, ancho: 5 }).perimetroConParapetoM).toBe(26);
  });

  it('acepta número, nombre y otros valores del sector', () => {
    const s = sectorManual({ largo: 6, ancho: 4, n: 2, inclinacionGrados: 15, altoBabetaM: 0.2 });
    expect(s).toMatchObject({ id: 'sector-2', nombre: 'Sector 2', areaPlantaM2: 24, inclinacionGrados: 15, altoBabetaM: 0.2 });
  });

  it('convierte largo y ancho escritos como texto', () => {
    expect(sectorManual({ largo: '10', ancho: '2.5' })).toMatchObject({ areaPlantaM2: 25, perimetroConParapetoM: 25 });
  });

  it('sin largo o ancho queda con errores y no suma al total', () => {
    const s = sectorManual({ largo: 10 });
    expect(validarSector(s).length).toBeGreaterThan(0);
    expect(m2Total([s], 0.2)).toBe(0);
  });
});

describe('m² a presupuestar por sector (Etapa 3)', () => {
  it('cada sector se redondea a 0,5 y después se suma', async () => {
    const { m2APresupuestar, superficiePresupuestable } = await import('../medicion');
    const s = (area, incluido = true) => ({ incluido, areaPlantaM2: area, inclinacionGrados: 0, perimetroConParapetoM: 0, altoBabetaM: 0 });
    expect(m2APresupuestar(s(10.1), 0.2)).toBe(12.5); // 12,12
    expect(superficiePresupuestable([s(10.1), s(20.1), s(50, false)], 0.2)).toBe(37); // 12,5 + 24,5
    expect(superficiePresupuestable([s(-1)], 0.2)).toBe(0);
  });
});
