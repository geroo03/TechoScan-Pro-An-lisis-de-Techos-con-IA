import { describe, expect, it } from 'vitest';
import { enlaceWhatsApp, telefonoWhatsApp, textoEnvio } from '../whatsapp';

describe('teléfono para WhatsApp', () => {
  it.each([
    ['351 613-4658', '5493516134658'],
    ['0351 15 613-4658', '5493516134658'],
    ['351 15 6134658', '5493516134658'],
    ['+54 9 351 613 4658', '5493516134658'],
    ['54 351 6134658', '5493516134658'],
    ['11 15 2345-6789', '5491123456789'],
    ['3543 15 41-2345', '5493543412345'],
  ])('%s → %s', (entrada, salida) => {
    expect(telefonoWhatsApp(entrada)).toBe(salida);
  });

  it('sin número válido → null y wa.me sin número', () => {
    expect(telefonoWhatsApp('613-4658')).toBeNull();
    expect(telefonoWhatsApp('')).toBeNull();
    expect(enlaceWhatsApp('', 'hola')).toBe('https://wa.me/?text=hola');
  });

  it('enlace con texto codificado', () => {
    expect(enlaceWhatsApp('351 613-4658', 'Hola Juan, ¿cómo va?')).toBe(
      `https://wa.me/5493516134658?text=${encodeURIComponent('Hola Juan, ¿cómo va?')}`,
    );
  });

  it('texto corto con el primer nombre y el número', () => {
    expect(textoEnvio({ cliente: 'Juan Pérez', numero: '0012', empresa: 'AquaTech Solutions' }))
      .toBe('Hola Juan, te paso el presupuesto N° 0012 de AquaTech Solutions con el croquis del área a tratar. Cualquier duda, escribime.');
  });
});
