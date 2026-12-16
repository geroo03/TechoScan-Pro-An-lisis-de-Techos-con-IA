import { describe, expect, it } from 'vitest';
import { aceptadosDelMes, cambioDeEstado, fechaDelEstado, migrarEstado } from '../estados';

describe('estados del presupuesto', () => {
  it('migra los estados viejos', () => {
    expect(migrarEstado('pendiente')).toBe('borrador');
    expect(migrarEstado('en_proceso')).toBe('aceptado');
    expect(migrarEstado('completado')).toBe('aceptado');
    expect(migrarEstado('enviado')).toBe('enviado');
    expect(migrarEstado(undefined)).toBe('borrador');
  });

  it('guarda la fecha de cada cambio', () => {
    const p = { estado: 'borrador', fechasEstado: { borrador: '2026-12-01T10:00:00.000Z' } };
    const c = cambioDeEstado(p, 'enviado', new Date('2026-12-02T10:00:00.000Z'));
    expect(c).toEqual({ estado: 'enviado', fechasEstado: { borrador: '2026-12-01T10:00:00.000Z', enviado: '2026-12-02T10:00:00.000Z' } });
    expect(fechaDelEstado({ ...p, ...c })).toBe('2026-12-02T10:00:00.000Z');
    expect(cambioDeEstado(p, 'inventado')).toBeNull();
  });

  it('cuenta los aceptados del mes por la fecha de aceptado', () => {
    const lista = [
      { estado: 'aceptado', fechasEstado: { aceptado: '2026-12-05T12:00:00.000Z' } },
      { estado: 'aceptado', fechasEstado: { aceptado: '2026-11-28T12:00:00.000Z' } },
      { estado: 'rechazado', fechasEstado: { aceptado: '2026-12-05T12:00:00.000Z' } },
      { estado: 'completado' }, // viejo, sin fecha: no cuenta
    ];
    expect(aceptadosDelMes(lista, new Date('2026-12-20T12:00:00.000Z'))).toHaveLength(1);
  });
});
