import { describe, it, expect } from 'vitest';
import { codificar, enlacePanel, hayAlgoParaPanel, medicionParaPanel, URL_PANEL } from '../panelAquaTech';

const decodificar = (texto) => {
  const b64 = texto.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
};

const modelo = {
  cliente: { nombre: 'Ana Pérez', telefono: '351 555-1234' },
  direccion: 'Caseros 100, Córdoba',
  clientePlan: true,
  vivienda: '12',
  descuento: 50000,
  trabajoARealizar: ['Sector 1 - Losa: membrana líquida'],
  filasManoDeObra: [
    { detalle: 'Sector 1 - Losa: Membrana líquida', sector: 'Sector 1 - Losa', sistema: 'Membrana líquida', cantidad: 48.5, unidad: 'm²', precioUnitario: 10000 },
    { detalle: 'Sector 2 - Alero: Membrana líquida', sector: 'Sector 2 - Alero', sistema: 'Membrana líquida', cantidad: 6, unidad: 'm²', precioUnitario: null },
  ],
  materiales: [{ detalle: 'Membrana 20 kg', cantidad: 3, precioUnitario: null }, { detalle: '', cantidad: null, precioUnitario: null }],
  garantia: '5 años',
  plazo: '3 días',
  formaPago: '',
  inicioEstimado: '2026-12-20',
};

describe('medicionParaPanel', () => {
  it('pasa cliente, sectores como mano de obra y materiales, sin perder precios vacíos', () => {
    const m = medicionParaPanel(modelo);
    expect(m.app).toBe('techoscan');
    expect(m.v).toBe(1);
    expect(m.cliente).toEqual({ nombre: 'Ana Pérez', telefono: '351 555-1234', direccion: 'Caseros 100, Córdoba' });
    expect(m.lineas).toEqual([
      { tipo: 'mano', descripcion: 'Membrana líquida', detalle: 'Sector 1 - Losa', cantidad: 48.5, unidad: 'm²', precio: 10000 },
      { tipo: 'mano', descripcion: 'Membrana líquida', detalle: 'Sector 2 - Alero', cantidad: 6, unidad: 'm²', precio: null },
      { tipo: 'material', descripcion: 'Membrana 20 kg', cantidad: 3, unidad: 'u', precio: null },
    ]);
    expect(m.notas).toContain('Cliente del Plan de Mantenimiento, vivienda 12');
    expect(m.notas).toContain('Inicio estimado: 20/12/2026.');
  });

  it('sin sectores ni materiales no hay nada para pasar', () => {
    expect(hayAlgoParaPanel({ filasManoDeObra: [], materiales: [] })).toBe(false);
    expect(hayAlgoParaPanel(modelo)).toBe(true);
  });
});

describe('enlacePanel', () => {
  it('arma el link al panel con la medición en el #, legible con tildes y m²', () => {
    const url = enlacePanel(modelo);
    expect(url.startsWith(`${URL_PANEL}#medicion=`)).toBe(true);
    expect(decodificar(url.split('#medicion=')[1])).toEqual(medicionParaPanel(modelo));
  });

  it('codificar es base64url', () => {
    expect(codificar({ a: 'ñ²' })).toMatch(/^[A-Za-z0-9_-]+$/);
  });
});
