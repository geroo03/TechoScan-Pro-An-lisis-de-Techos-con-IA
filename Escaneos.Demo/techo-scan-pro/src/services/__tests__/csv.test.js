import { describe, expect, it } from 'vitest';
import { armarCSV, celdaCSV } from '../csv';

describe('CSV', () => {
  it('duplica las comillas y encierra el texto', () => {
    expect(celdaCSV('Techo "losa"')).toBe('"Techo ""losa"""');
  });
  it('neutraliza celdas que empiezan como fórmula', () => {
    for (const peligrosa of ['=HYPERLINK("x")', '+1', '-2+3', '@SUM(A1)', '\tx', '\rx']) {
      expect(celdaCSV(peligrosa).startsWith(`"'`)).toBe(true);
    }
    expect(celdaCSV('Calle 1')).toBe('"Calle 1"');
  });
  it('deja los números como números y vacío lo que no hay', () => {
    expect(celdaCSV(134.5)).toBe('134.5');
    expect(celdaCSV(null)).toBe('""');
  });
  it('arma filas con CRLF', () => {
    expect(armarCSV([['a', 1], ['b', 2]])).toBe('"a",1\r\n"b",2');
  });
});
