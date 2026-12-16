import { describe, expect, it } from 'vitest';
import { configuracionPorDefecto } from '../storage';
import {
  armarPresupuesto, filaMaterial, leyendaCroquis, siguienteNumero, tablaCroquis, textoNumero,
} from '../presupuestoPapel';

// Sector de 10 × 10 sin inclinación ni babeta: 100 m² × 1,2 = 120 m² con margen
const sector = (n, extra = {}) => ({
  id: `s${n}`, nombre: `Losa ${n}`, incluido: true, poligono: null,
  areaPlantaM2: 100, inclinacionGrados: 0, perimetroConParapetoM: 0, altoBabetaM: 0, ...extra,
});

const proyecto = (extra = {}) => ({
  numero: 12,
  fechaCreacion: '2026-12-08T12:00:00.000Z',
  cliente: { nombre: 'Juan Pérez', telefono: '351 555-1234' },
  ubicacion: { direccion: 'Av. Colón 1000', ciudad: 'Córdoba' },
  margen: 0.2,
  sectores: [sector(1), sector(2, { incluido: false })],
  trabajosSeleccionados: ['membrana_geotextil'],
  ...extra,
});

const config = configuracionPorDefecto();

describe('armarPresupuesto', () => {
  it('criterio 1: con un sector incluido y otro no, cobra solo el incluido', () => {
    const p = armarPresupuesto(proyecto(), config);
    expect(p.completo).toBe(true);
    expect(p.filasManoDeObra).toHaveLength(1);
    expect(p.filasManoDeObra[0]).toMatchObject({
      detalle: 'Sector 1 - Losa 1: Membrana asfáltica con geotextil y pintura',
      cantidad: 120,
      precioUnitario: 20000,
      subtotal: 2400000,
    });
    expect(p.total).toBe(2400000);
    expect(p.trabajoARealizar).toEqual(['Sector 1 - Losa 1: membrana asfáltica con geotextil y pintura']);
    // El croquis muestra los dos
    expect(tablaCroquis(proyecto()).map((f) => [f.n, f.incluido, f.m2ConMargen])).toEqual([[1, true, 120], [2, false, 120]]);
  });

  it('una fila por sector y sistema; cada sector se redondea a 0,5 m²', () => {
    const p = armarPresupuesto(proyecto({
      sectores: [sector(1, { areaPlantaM2: 10.1 }), sector(2, { areaPlantaM2: 20.1 })], // 12,12 y 24,12
      trabajosSeleccionados: ['pintura', 'membrana_aluminio'],
    }), config);
    expect(p.filasManoDeObra.map((f) => f.cantidad)).toEqual([12.5, 24.5, 12.5, 24.5]);
    expect(p.subtotalManoDeObra).toBe(37 * 10000 + 37 * 17000);
  });

  it('criterio 2: cliente del plan → 50% solo sobre la mano de obra con descuento, no sobre materiales', () => {
    const p = armarPresupuesto(proyecto({
      trabajosSeleccionados: ['pintura', 'capa_aisladora'],
      datosPresupuesto: { clientePlan: true, vivienda: '14', materiales: [{ detalle: 'Membrana', cantidad: '2', precioUnitario: '50000' }] },
    }), { ...config, precios: { sistemas: { ...config.precios.sistemas, capa_aisladora: 30000 } } });
    expect(p.subtotalManoDeObra).toBe(120 * 10000 + 120 * 30000);
    expect(p.descuento).toBe(600000); // 50% de la pintura; la capa aisladora no tiene descuento
    expect(p.totalManoDeObra).toBe(4200000);
    expect(p.totalMateriales).toBe(100000);
    expect(p.total).toBe(4300000);
  });

  it('sin plan no hay descuento', () => {
    expect(armarPresupuesto(proyecto(), config).descuento).toBe(0);
  });

  it('criterio 3: sin precio no hay total y dice qué falta', () => {
    const p = armarPresupuesto(proyecto({ trabajosSeleccionados: ['membrana_cementicia'] }), config);
    expect(p.completo).toBe(false);
    expect(p.total).toBeNull();
    expect(p.faltantes).toEqual(['Precio por m² de "Membrana cementicia flexible" (Configuración → Precios).']);
  });

  it('material sin precio, plan sin vivienda o nada incluido también frenan el PDF', () => {
    const p = armarPresupuesto(proyecto({
      sectores: [sector(1, { incluido: false })],
      datosPresupuesto: { clientePlan: true, vivienda: ' ', materiales: [{ detalle: 'Pintura', cantidad: '3', precioUnitario: '' }] },
    }), config);
    expect(p.faltantes).toEqual([
      'Ningún sector incluido tiene m² para presupuestar.',
      'Material "Pintura": falta cantidad o precio.',
      'Número de vivienda del Cliente del Plan.',
    ]);
  });

  it('filas de materiales vacías se ignoran', () => {
    const p = armarPresupuesto(proyecto({ datosPresupuesto: { materiales: [{ detalle: '', cantidad: '', precioUnitario: '' }] } }), config);
    expect(p.materiales).toEqual([]);
    expect(p.completo).toBe(true);
  });

  it('IVA solo si hay porcentaje, sobre mano de obra y materiales', () => {
    const p = armarPresupuesto(proyecto(), { ...config, fiscal: { condicion: 'RI', ivaPorcentaje: 21 } });
    expect(p.iva).toEqual({ porcentaje: 21, monto: 504000 });
    expect(p.total).toBe(2904000);
  });

  it('proyecto viejo sin sectores: una fila con la superficie total', () => {
    const p = armarPresupuesto({ superficie: 50, trabajosSeleccionados: ['pintura'], cliente: {}, ubicacion: {} }, config);
    expect(p.filasManoDeObra.map((f) => [f.detalle, f.cantidad, f.subtotal])).toEqual([['Superficie total: Pintura', 50, 500000]]);
  });

  it('datos del encabezado y garantía', () => {
    const p = armarPresupuesto(proyecto({ trabajosSeleccionados: ['pintura', 'membrana_geotextil'] }), config);
    expect(p).toMatchObject({ numero: 12, validezDias: 7, direccion: 'Av. Colón 1000, Córdoba', clientePlan: false });
    expect(p.garantia).toBe('Pintura: 2 años · Membrana asfáltica con geotextil y pintura: 10 años');
    expect(armarPresupuesto(proyecto(), config).garantia).toBe('10 años');
  });
});

describe('auxiliares', () => {
  it('filaMaterial convierte texto a número', () => {
    expect(filaMaterial({ detalle: ' Rollo ', cantidad: '2,5'.replace(',', '.'), precioUnitario: '1000' }))
      .toEqual({ detalle: 'Rollo', cantidad: 2.5, precioUnitario: 1000, subtotal: 2500 });
  });

  it('leyenda con tolerancia en blanco hasta que Martín la defina', () => {
    expect(leyendaCroquis(0.2, null)).toContain('margen de 20% a favor');
    expect(leyendaCroquis(0.2, null)).toContain('difiere más de __%');
    expect(leyendaCroquis(0.15, 10)).toContain('difiere más de 10%');
  });

  it('número correlativo', () => {
    expect(siguienteNumero([])).toBe(1);
    expect(siguienteNumero([{ numero: 3 }, { numero: 7 }, {}])).toBe(8);
    expect(textoNumero(12)).toBe('0012');
    expect(textoNumero(undefined)).toBe('');
  });
});
