import { describe, expect, it } from 'vitest';
import { armarRespaldo, combinarConfiguracion, configuracionPorDefecto, leerRespaldo, migrarProyectos } from '../storage';

describe('configuración', () => {
  it('por defecto: datos de AquaTech, sin dirección y sin IVA', () => {
    const c = configuracionPorDefecto();
    expect(c.empresa).toMatchObject({ nombre: 'AquaTech Solutions', telefono: '351 613-4658', direccion: '' });
    expect(c.fiscal).toEqual({ condicion: '', ivaPorcentaje: null });
    expect(c.medicion).toEqual({ margen: 0.2, altoBabetaM: 0.3 });
  });

  it('la config de la demo vieja se reemplaza y pierde margen, mano de obra e IVA 16%', () => {
    const vieja = { empresa: { nombre: 'TechoScan Pro', direccion: 'Av. Principal #123' }, precios: { manoDeObra: 150, margen: 20, iva: 16 } };
    const c = combinarConfiguracion(vieja);
    expect(c.empresa.nombre).toBe('AquaTech Solutions');
    expect(c.precios).toEqual({ sistemas: configuracionPorDefecto().precios.sistemas });
  });

  it('conserva los precios que cargó Martín y suma los sistemas nuevos', () => {
    const c = combinarConfiguracion({ empresa: { nombre: 'AquaTech Solutions' }, precios: { sistemas: { pintura: 12000 } } });
    expect(c.precios.sistemas.pintura).toBe(12000);
    expect(c.precios.sistemas.membrana_geotextil).toBe(20000);
  });
});

describe('respaldo', () => {
  const p = (id, nombre) => ({ id, cliente: { nombre } });

  it('ida y vuelta, combinando por id (gana el del archivo)', () => {
    const texto = armarRespaldo([p('1', 'Ana (archivo)'), p('3', 'Lía')], configuracionPorDefecto());
    const r = leerRespaldo(texto, [p('1', 'Ana (local)'), p('2', 'Juan')]);
    expect(r.cantidad).toBe(2);
    expect(r.proyectos.map((x) => `${x.id}:${x.cliente.nombre}`)).toEqual(['1:Ana (archivo)', '3:Lía', '2:Juan']);
    expect(r.configuracion.empresa.nombre).toBe('AquaTech Solutions');
  });

  it('rechaza archivos que no son respaldos', () => {
    expect(() => leerRespaldo('no es json')).toThrow('no es JSON');
    expect(() => leerRespaldo(JSON.stringify({ app: 'otra', proyectos: [] }))).toThrow('no es un respaldo de esta app');
    expect(() => leerRespaldo(JSON.stringify({ app: 'aquatech-medidor' }))).toThrow();
  });
});

describe('migración de proyectos (Etapa 3)', () => {
  it('estados nuevos y número correlativo por fecha de creación', () => {
    const lista = migrarProyectos([
      { id: 'b', estado: 'completado', fechaCreacion: '2026-12-02T00:00:00.000Z' },
      { id: 'a', estado: 'pendiente', fechaCreacion: '2026-12-01T00:00:00.000Z' },
      { id: 'c', estado: 'enviado', numero: 5, fechaCreacion: '2026-11-01T00:00:00.000Z' },
    ]);
    expect(lista.map((p) => [p.id, p.estado, p.numero])).toEqual([['b', 'aceptado', 7], ['a', 'borrador', 6], ['c', 'enviado', 5]]);
  });

  it('config nueva: validez 7 días y tolerancia en blanco', () => {
    expect(configuracionPorDefecto().presupuesto).toEqual({ validezDias: 7, toleranciaPct: null, formaPagoHabitual: '' });
  });
});
