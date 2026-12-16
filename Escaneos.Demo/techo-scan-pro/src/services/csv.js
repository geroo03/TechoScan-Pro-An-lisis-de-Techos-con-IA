// CSV seguro para abrir en Excel o Google Sheets.

/**
 * Una celda: las comillas se duplican y todo va entre comillas. Si empieza con =, +, -, @,
 * tabulación o retorno de carro, se le antepone ' para que la planilla no la ejecute como
 * fórmula (inyección de fórmulas en CSV). Los números se dejan como están.
 */
export const celdaCSV = (valor) => {
  if (valor === null || valor === undefined) return '""';
  if (typeof valor === 'number' && Number.isFinite(valor)) return String(valor);
  let texto = String(valor);
  if (/^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
  return `"${texto.replace(/"/g, '""')}"`;
};

/** Filas (arrays) a texto CSV, con fin de línea CRLF */
export const armarCSV = (filas) => filas.map((fila) => fila.map(celdaCSV).join(',')).join('\r\n');
