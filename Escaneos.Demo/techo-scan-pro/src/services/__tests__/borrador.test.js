import { describe, expect, it } from 'vitest';
import { interpretarBorrador, serializarBorrador, tieneDatos } from '../borrador';

const vacio = { cliente: { nombre: '', telefono: '' }, ubicacion: { direccion: '' }, sectores: [{ id: 's1' }], trabajosSeleccionados: [] };

describe('borrador del presupuesto en carga', () => {
  it('un formulario vacío no se guarda', () => {
    expect(tieneDatos(vacio)).toBe(false);
    expect(tieneDatos({ ...vacio, cliente: { nombre: 'Ana' } })).toBe(true);
    expect(tieneDatos({ ...vacio, sectores: [{ id: 's1', poligono: {} }] })).toBe(true);
  });

  it('ida y vuelta: guarda la foto una sola vez y el presupuesto se recalcula', () => {
    const form = { ...vacio, cliente: { nombre: 'Ana' }, imagen: 'data:x', imagenPreview: 'data:x', presupuesto: { total: 1 } };
    const texto = serializarBorrador(form, 2, new Date('2026-12-08T10:00:00.000Z'));
    expect(texto).not.toContain('imagenPreview');
    expect(interpretarBorrador(texto)).toEqual({
      fecha: '2026-12-08T10:00:00.000Z',
      paso: 2,
      formData: { ...vacio, cliente: { nombre: 'Ana' }, imagen: 'data:x', imagenPreview: 'data:x', presupuesto: null },
    });
  });

  it('un borrador roto o de otra versión se ignora', () => {
    expect(interpretarBorrador('no es json')).toBeNull();
    expect(interpretarBorrador(JSON.stringify({ version: 2, formData: vacio }))).toBeNull();
    expect(interpretarBorrador(JSON.stringify({ version: 1, formData: { cliente: {} } }))).toBeNull();
    expect(interpretarBorrador(JSON.stringify({ version: 1, paso: -3, formData: vacio })).paso).toBe(0);
  });
});
