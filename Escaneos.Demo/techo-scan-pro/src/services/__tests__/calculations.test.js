import { describe, expect, it } from 'vitest';
import {
  SISTEMAS, buscarSistema, calcularPresupuesto, formatearMoneda, formatearSuperficie,
  precioDe, preciosIniciales, textoGarantia,
} from '../calculations';

// Configuración con los precios iniciales (los publicados para techos vírgenes)
const config = (extra = {}) => ({ precios: { sistemas: preciosIniciales() }, ...extra });

describe('catálogo de sistemas (docs/aquatech/01-contexto-negocio.md)', () => {
  it('tiene las garantías escritas de AquaTech', () => {
    expect(textoGarantia(buscarSistema('pintura').garantia)).toBe('2 años');
    expect(textoGarantia(buscarSistema('membrana_aluminio').garantia)).toBe('5 años');
    expect(textoGarantia(buscarSistema('membrana_geotextil').garantia)).toBe('10 años');
    expect(textoGarantia(buscarSistema('membrana_cementicia').garantia)).toBe('15 a 25 años');
    expect(textoGarantia(buscarSistema('capa_aisladora').garantia)).toBe('10 a 15 años');
    expect(textoGarantia(buscarSistema('piletas').garantia)).toBe('25 años');
    expect(textoGarantia(null)).toBe('Según el sistema');
  });

  it('arranca solo con los 4 precios publicados y el resto vacío', () => {
    expect(preciosIniciales()).toEqual({
      pintura: 10000, pintura_geotextil: 15000, membrana_aluminio: 17000, membrana_geotextil: 20000,
      membrana_cementicia: null, capa_aisladora: null, piletas: null,
    });
    expect(new Set(SISTEMAS.map((s) => s.id)).size).toBe(SISTEMAS.length);
  });

  it('precioDe ignora precios vacíos, cero, negativos o que no son números', () => {
    const c = { precios: { sistemas: { a: 0, b: -5, c: '100', d: NaN, e: 2500 } } };
    expect(['a', 'b', 'c', 'd', 'x'].map((id) => precioDe(c, id))).toEqual([null, null, null, null, null]);
    expect(precioDe(c, 'e')).toBe(2500);
    expect(precioDe(undefined, 'e')).toBeNull();
  });
});

describe('calcularPresupuesto', () => {
  it('multiplica el precio por m² por la superficie, sin factores ni margen', () => {
    const p = calcularPresupuesto({ superficie: 80, trabajosSeleccionados: ['membrana_aluminio'], config: config() });
    expect(p.detalleTrabajos[0]).toMatchObject({ nombre: 'Membrana asfáltica con aluminio', precioM2: 17000, costoFinal: 1360000 });
    expect(p).toMatchObject({ completo: true, manoDeObra: 1360000, iva: null, total: 1360000, faltantes: [] });
  });

  it('suma varios sistemas y redondea a pesos', () => {
    const p = calcularPresupuesto({ superficie: 104.56, trabajosSeleccionados: ['pintura', 'pintura_geotextil'], config: config() });
    expect(p.detalleTrabajos.map((t) => t.costoFinal)).toEqual([1045600, 1568400]);
    expect(p.total).toBe(2614000);
  });

  it('sin precio no hay total y nombra lo que falta', () => {
    const p = calcularPresupuesto({ superficie: 50, trabajosSeleccionados: ['pintura', 'piletas'], config: config() });
    expect(p.completo).toBe(false);
    expect(p.faltantes).toEqual(['Impermeabilización cementicia de piletas']);
    expect(p.manoDeObra).toBeNull();
    expect(p.total).toBeNull();
    expect(p.detalleTrabajos[0].costoFinal).toBe(500000);
    expect(p.detalleTrabajos[1].costoFinal).toBeNull();
  });

  it('sin superficie o sin sistemas no está completo', () => {
    expect(calcularPresupuesto({ superficie: 0, trabajosSeleccionados: ['pintura'], config: config() }).total).toBeNull();
    expect(calcularPresupuesto({ superficie: 10, trabajosSeleccionados: [], config: config() }).total).toBeNull();
  });

  it('IVA solo si hay porcentaje cargado en Configuración', () => {
    const sin = calcularPresupuesto({ superficie: 100, trabajosSeleccionados: ['pintura'], config: config({ fiscal: { condicion: '', ivaPorcentaje: null } }) });
    expect(sin.iva).toBeNull();
    expect(sin.total).toBe(1000000);
    const con = calcularPresupuesto({ superficie: 100, trabajosSeleccionados: ['pintura'], config: config({ fiscal: { ivaPorcentaje: 21 } }) });
    expect(con.iva).toEqual({ porcentaje: 21, monto: 210000 });
    expect(con.total).toBe(1210000);
  });

  it('ignora ids que no existen', () => {
    const p = calcularPresupuesto({ superficie: 10, trabajosSeleccionados: ['membrana_tpo', 'pintura'], config: config() });
    expect(p.detalleTrabajos.map((t) => t.id)).toEqual(['pintura']);
  });
});

describe('formatos es-AR', () => {
  it('pesos sin centavos y guion si no hay valor', () => {
    expect(formatearMoneda(1360000).replace(/\s/g, ' ')).toBe('$ 1.360.000');
    expect(formatearMoneda(null)).toBe('—');
    expect(formatearMoneda(undefined)).toBe('—');
  });
  it('superficie con coma decimal', () => {
    expect(formatearSuperficie(134.4672)).toBe('134,47 m²');
    expect(formatearSuperficie(15000)).toBe('15.000 m²');
  });
});
