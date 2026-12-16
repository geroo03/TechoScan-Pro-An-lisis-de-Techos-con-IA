// PDF del presupuesto (Etapa 3): hoja 1 con el formato del modelo en papel
// (docs/aquatech/assets/Presupuesto-modelo-actual.pdf) y hoja 2 con el croquis del área a tratar.
// Se carga con import() desde el detalle del proyecto: jsPDF no va en el bundle inicial.
import { jsPDF } from 'jspdf';
import { formatearFecha, formatearMoneda, formatearSuperficie } from './calculations';
import { TEXTO_DESCUENTO_PLAN, TEXTO_LEGAL, textoNumero } from './presupuestoPapel';

// A4 en mm
const ANCHO = 210;
const ALTO = 297;
const MX = 15; // margen lateral
const UTIL = ANCHO - 2 * MX;
const LIMITE = ALTO - 18; // más abajo, página nueva

// Columnas de las tablas (x de inicio de cada columna numérica, alineadas a la derecha)
const COL_CANT = 128;
const COL_PRECIO = 162;
const COL_SUB = ANCHO - MX - 2;

// jsPDF con Helvetica solo tiene Latin-1: se cambian los caracteres que no entran.
const latin1 = (t) => String(t ?? '')
  .replace(/[  ]/g, ' ')
  .replace(/[−–—]/g, '-')
  .replace(/[“”]/g, '"')
  .replace(/[‘’]/g, "'")
  .replace(/[^\x00-\xff]/g, '');
const moneda = (v) => latin1(formatearMoneda(v));
const m2 = (v) => (v === null || v === undefined ? '-' : latin1(formatearSuperficie(v)));
const cantidad = (v) => (v === null || v === undefined ? '' : latin1(new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 }).format(v)));
const fechaLarga = (iso) => (iso ? formatearFecha(iso) : '');
// "2026-12-15" (fecha de un input) → 15/12/2026 sin corrimiento de zona horaria
const fechaInput = (aaaammdd) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(aaaammdd || '');
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
};

const crearDoc = () => new jsPDF({ unit: 'mm', format: 'a4' });

// ---------- Piezas de la hoja ----------

const encabezado = (doc, { logo, numero, titulo, subtitulo }) => {
  doc.setFillColor(236, 236, 236);
  doc.roundedRect(MX, 10, UTIL, 26, 3, 3, 'F');
  if (logo) doc.addImage(logo, 'PNG', MX + 4, 14.5, 46, 17.8, 'logo', 'FAST');
  const xd = ANCHO - MX - 4;
  // Pastilla negra con el número
  const etiqueta = `PRESUPUESTO N° ${textoNumero(numero) || '..........'}`;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  const anchoEtiqueta = doc.getTextWidth(etiqueta) + 8;
  doc.setFillColor(17, 17, 17);
  doc.roundedRect(xd - anchoEtiqueta, 13, anchoEtiqueta, 5.5, 1.2, 1.2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.text(etiqueta, xd - 4, 16.9, { align: 'right' });
  doc.setTextColor(17, 17, 17);
  doc.setFontSize(15);
  doc.text(latin1(titulo), xd, 26, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(90, 90, 90);
  doc.text(latin1(subtitulo), xd, 31.5, { align: 'right' });
  doc.setTextColor(0, 0, 0);
  return 44;
};

/** Campo "ETIQUETA valor" con línea punteada abajo, en media hoja (col 0 o 1). */
const campo = (doc, y, col, etiqueta, valor) => {
  const x = col === 0 ? MX : MX + UTIL / 2 + 4;
  const ancho = UTIL / 2 - 4;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text(latin1(etiqueta), x, y);
  const xv = x + doc.getTextWidth(latin1(etiqueta)) + 3;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const lineas = doc.splitTextToSize(latin1(valor || ''), x + ancho - xv);
  doc.text(lineas[0] || '', xv, y);
  doc.setLineDashPattern([0.6, 0.6], 0);
  doc.setDrawColor(120, 120, 120);
  doc.setLineWidth(0.2);
  doc.line(x, y + 1.8, x + ancho, y + 1.8);
  doc.setLineDashPattern([], 0);
};

const casilla = (doc, x, y, marcada) => {
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.3);
  doc.roundedRect(x, y - 2.8, 3, 3, 0.5, 0.5, 'S');
  if (marcada) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('X', x + 0.6, y - 0.3);
    doc.setFont('helvetica', 'normal');
  }
};

const barraSeccion = (doc, y, texto) => {
  doc.setFillColor(17, 17, 17);
  doc.roundedRect(MX, y, UTIL, 7, 1.5, 1.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(latin1(texto), MX + 4, y + 4.9);
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'normal');
  return y + 7;
};

const cabeceraTabla = (doc, y, columnas) => {
  doc.setFillColor(51, 51, 51);
  doc.rect(MX, y, UTIL, 7, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(columnas[0], MX + 2, y + 4.7);
  doc.text(columnas[1], COL_CANT, y + 4.7, { align: 'right' });
  doc.text(columnas[2], COL_PRECIO, y + 4.7, { align: 'right' });
  doc.text(columnas[3], COL_SUB, y + 4.7, { align: 'right' });
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'normal');
  return y + 7;
};

const filaTabla = (doc, y, { detalle, cant, precio, sub }) => {
  doc.setFontSize(8.5);
  const lineas = doc.splitTextToSize(latin1(detalle), COL_CANT - MX - 28);
  const alto = Math.max(6.5, lineas.length * 3.8 + 2.7);
  doc.text(lineas, MX + 2, y + 4.3);
  doc.text(cant, COL_CANT, y + 4.3, { align: 'right' });
  doc.text(precio, COL_PRECIO, y + 4.3, { align: 'right' });
  doc.text(sub, COL_SUB, y + 4.3, { align: 'right' });
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.2);
  doc.line(MX, y + alto, ANCHO - MX, y + alto);
  return y + alto;
};

const filaTotal = (doc, y, texto, valor, { fondo = true, negrita = true, grande = false } = {}) => {
  const alto = grande ? 9 : 7;
  if (fondo) {
    doc.setFillColor(236, 236, 236);
    doc.rect(MX, y, UTIL, alto, 'F');
  }
  doc.setFont('helvetica', negrita ? 'bold' : 'normal');
  doc.setFontSize(grande ? 12 : 8.5);
  const lineas = doc.splitTextToSize(latin1(texto), COL_PRECIO - MX - 10);
  const altoReal = Math.max(alto, lineas.length * 3.8 + 3);
  doc.text(lineas, MX + 2, y + (grande ? 6.2 : 4.7));
  doc.text(valor, COL_SUB, y + (grande ? 6.2 : 4.7), { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setDrawColor(200, 200, 200);
  doc.line(MX, y + altoReal, ANCHO - MX, y + altoReal);
  return y + altoReal;
};

const firmas = (doc, y, izquierda, derecha) => {
  const mitad = UTIL / 2;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);
  doc.line(MX, y, MX + mitad - 6, y);
  doc.line(MX + mitad + 6, y, ANCHO - MX, y);
  doc.setFontSize(7.5);
  doc.setTextColor(70, 70, 70);
  doc.text(doc.splitTextToSize(latin1(izquierda), mitad - 8), MX, y + 4);
  doc.text(doc.splitTextToSize(latin1(derecha), mitad - 8), MX + mitad + 6, y + 4);
  doc.setTextColor(0, 0, 0);
};

/** Pie de página con número de hoja (en todas las hojas, al final). */
const numerarHojas = (doc, texto) => {
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i += 1) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setTextColor(130, 130, 130);
    doc.text(latin1(texto), MX, ALTO - 8);
    doc.text(`Hoja ${i} de ${total}`, ANCHO - MX, ALTO - 8, { align: 'right' });
  }
  doc.setTextColor(0, 0, 0);
};

// ---------- Hoja 1: presupuesto ----------

const hojaPresupuesto = (doc, { modelo, empresa, logo }) => {
  let y = encabezado(doc, {
    logo,
    numero: modelo.numero,
    titulo: 'Presupuesto de trabajo',
    subtitulo: `Fecha ${fechaLarga(modelo.fecha)} · Válido por ${modelo.validezDias} días`,
  });
  const nueva = (alto) => {
    if (y + alto > LIMITE) {
      doc.addPage();
      y = 15;
    }
  };

  campo(doc, y, 0, 'CLIENTE', modelo.cliente.nombre);
  campo(doc, y, 1, 'TELÉFONO', modelo.cliente.telefono);
  y += 8;
  campo(doc, y, 0, 'DIRECCIÓN DE LA OBRA', modelo.direccion);
  // Cliente del plan con casillas, como en el papel
  const x = MX + UTIL / 2 + 4;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('CLIENTE DEL PLAN', x, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  let xc = x + doc.getTextWidth('CLIENTE DEL PLAN') + 4;
  casilla(doc, xc, y, modelo.clientePlan);
  const si = `Sí, vivienda N° ${modelo.clientePlan ? latin1(modelo.vivienda) : '......'}`;
  doc.text(si, xc + 4.5, y);
  xc += 4.5 + doc.getTextWidth(si) + 4;
  casilla(doc, xc, y, !modelo.clientePlan);
  doc.text('No', xc + 4.5, y);
  doc.setLineDashPattern([0.6, 0.6], 0);
  doc.setDrawColor(120, 120, 120);
  doc.setLineWidth(0.2);
  doc.line(x, y + 1.8, ANCHO - MX, y + 1.8);
  doc.setLineDashPattern([], 0);
  y += 7;

  // Trabajo a realizar
  y = barraSeccion(doc, y, 'Trabajo a realizar') + 5;
  doc.setFontSize(9);
  for (const linea of modelo.trabajoARealizar) {
    const partes = doc.splitTextToSize(latin1(linea), UTIL - 4);
    nueva(partes.length * 4.2);
    doc.text(partes, MX + 2, y);
    y += partes.length * 4.2;
  }
  y += 2;

  // Mano de obra
  nueva(30);
  y = barraSeccion(doc, y + 1, 'Mano de obra');
  y = cabeceraTabla(doc, y, ['Detalle', 'Cantidad (m² / u.)', 'Precio unitario', 'Subtotal']);
  for (const f of modelo.filasManoDeObra) {
    nueva(8);
    y = filaTabla(doc, y, {
      detalle: f.detalle,
      cant: `${cantidad(f.cantidad)} ${f.unidad === 'm²' ? 'm²' : 'u.'}`,
      precio: moneda(f.precioUnitario),
      sub: moneda(f.subtotal),
    });
  }
  nueva(24);
  y = filaTotal(doc, y, 'Subtotal mano de obra', moneda(modelo.subtotalManoDeObra));
  y = filaTotal(doc, y, TEXTO_DESCUENTO_PLAN, modelo.clientePlan ? `- ${moneda(modelo.descuento)}` : '-', { fondo: false, negrita: false });
  y = filaTotal(doc, y, 'Total mano de obra', moneda(modelo.totalManoDeObra));

  // Materiales
  nueva(30);
  y = barraSeccion(doc, y + 3, 'Materiales');
  y = cabeceraTabla(doc, y, ['Detalle', 'Cantidad', 'Precio unitario', 'Subtotal']);
  if (modelo.materiales.length === 0) {
    y = filaTabla(doc, y, { detalle: 'Sin materiales cargados en este presupuesto.', cant: '', precio: '', sub: '' });
  }
  for (const m of modelo.materiales) {
    nueva(8);
    y = filaTabla(doc, y, { detalle: m.detalle, cant: cantidad(m.cantidad), precio: moneda(m.precioUnitario), sub: moneda(m.subtotal) });
  }
  y = filaTotal(doc, y, 'Total materiales', moneda(modelo.totalMateriales));
  if (modelo.iva) y = filaTotal(doc, y, `IVA (${modelo.iva.porcentaje}%)`, moneda(modelo.iva.monto), { fondo: false });

  // Total
  nueva(12);
  y = filaTotal(doc, y + 3, 'TOTAL DEL PRESUPUESTO', moneda(modelo.total), { grande: true }) + 7;

  nueva(40);
  campo(doc, y, 0, 'PLAZO ESTIMADO', modelo.plazo);
  campo(doc, y, 1, 'GARANTÍA', modelo.garantia);
  y += 8;
  campo(doc, y, 0, 'FORMA DE PAGO', modelo.formaPago);
  campo(doc, y, 1, 'INICIO ESTIMADO', fechaInput(modelo.inicioEstimado));
  y += 7;
  doc.setFontSize(7.5);
  doc.setTextColor(70, 70, 70);
  const legal = doc.splitTextToSize(latin1(TEXTO_LEGAL), UTIL);
  doc.text(legal, MX, y);
  doc.setTextColor(0, 0, 0);
  y += legal.length * 3.3 + 14;

  nueva(16);
  const responsable = [empresa.responsable, empresa.nombre, empresa.telefono && `WhatsApp ${empresa.telefono}`].filter(Boolean).join(' · ');
  firmas(doc, y, responsable, 'Aprobado por el Cliente: firma, aclaración y fecha');
};

// ---------- Hoja 2: croquis ----------

/** Cuadradito de leyenda: relleno (incluido) o con trama (no incluido). Sirve en blanco y negro. */
const muestra = (doc, x, y, incluido) => {
  const l = 4;
  if (incluido) {
    doc.setFillColor(150, 170, 220);
    doc.rect(x, y, l, l, 'F');
    doc.setLineWidth(0.6);
    doc.setLineDashPattern([], 0);
  } else {
    doc.setDrawColor(60, 60, 60);
    doc.setLineWidth(0.2);
    for (let k = 1; k < 2 * l; k += 1.2) {
      const x1 = x + Math.max(0, k - l);
      const y1 = y + Math.min(k, l);
      const x2 = x + Math.min(k, l);
      const y2 = y + Math.max(0, k - l);
      doc.line(x1, y1, x2, y2);
    }
    doc.setLineWidth(0.5);
    doc.setLineDashPattern([1, 0.7], 0);
  }
  doc.setDrawColor(0, 0, 0);
  doc.rect(x, y, l, l, 'S');
  doc.setLineDashPattern([], 0);
};

const hojaCroquis = (doc, { modelo, tabla, croquis, plano, empresa, logo, leyenda }) => {
  let y = encabezado(doc, {
    logo,
    numero: modelo.numero,
    titulo: 'Anexo: croquis del área a tratar',
    subtitulo: `Fecha ${fechaLarga(modelo.fecha)}`,
  });
  campo(doc, y, 0, 'CLIENTE', modelo.cliente.nombre);
  campo(doc, y, 1, 'DIRECCIÓN DE LA OBRA', modelo.direccion);
  y += 6;

  if (plano?.imagen) {
    // Plano estilo arquitectura (trae sus referencias y rótulo); la foto aérea va en una hoja aparte
    const alto = (UTIL * plano.alto) / plano.ancho;
    doc.addImage(plano.imagen, 'PNG', MX, y, UTIL, alto, 'plano', 'FAST');
    y += alto + 6;
  } else if (croquis?.imagen) {
    const alto = (UTIL * croquis.alto) / croquis.ancho;
    doc.addImage(croquis.imagen, 'JPEG', MX, y, UTIL, alto, 'croquis', 'FAST');
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.3);
    doc.rect(MX, y, UTIL, alto, 'S');
    y += alto + 4;
  } else {
    doc.setFillColor(245, 245, 245);
    doc.rect(MX, y, UTIL, 20, 'F');
    doc.setFontSize(9);
    doc.text('Los sectores se midieron a mano (sin dibujo en el mapa): ver la tabla.', ANCHO / 2, y + 11, { align: 'center' });
    y += 24;
  }

  // Leyenda de colores (el plano ya trae las suyas) y atribución
  if (!plano?.imagen) {
    doc.setFontSize(8);
    muestra(doc, MX, y - 3.2, true);
    doc.text('Incluido en el trabajo (relleno, borde continuo)', MX + 6, y);
    muestra(doc, MX + 92, y - 3.2, false);
    doc.text('No incluido (rayado, borde cortado)', MX + 98, y);
    y += 5;
  }
  doc.setFontSize(6.5);
  doc.setTextColor(90, 90, 90);
  const fuentes = [croquis?.atribucion && !plano?.imagen && `Imágenes: ${croquis.atribucion}`, 'Medidas: AquaTech Solutions, estimadas sobre la foto y verificables en obra.']
    .filter(Boolean).join(' · ');
  doc.text(doc.splitTextToSize(latin1(fuentes), UTIL), MX, y);
  doc.setTextColor(0, 0, 0);
  y += 7;

  // Tabla de sectores
  const cols = [
    { t: 'N°', x: MX + 2, a: 'left' },
    { t: 'Sector', x: MX + 10, a: 'left' },
    { t: 'Incluido', x: 92, a: 'left' },
    { t: 'En planta', x: 124, a: 'right' },
    { t: 'Inclinación', x: 145, a: 'right' },
    { t: 'Babeta', x: 165, a: 'right' },
    { t: 'Con margen', x: ANCHO - MX - 2, a: 'right' },
  ];
  doc.setFillColor(51, 51, 51);
  doc.rect(MX, y, UTIL, 6.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  cols.forEach((c) => doc.text(latin1(c.t), c.x, y + 4.4, { align: c.a }));
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'normal');
  y += 6.5;
  let totalIncluido = 0;
  for (const f of tabla) {
    if (y > LIMITE - 50) {
      doc.addPage();
      y = 15;
    }
    if (f.incluido && f.m2ConMargen) totalIncluido += f.m2ConMargen;
    const valores = [
      String(f.n),
      doc.splitTextToSize(latin1(f.nombre + (f.dibujado ? '' : ' (medido a mano)')), 92 - MX - 12)[0],
      f.incluido ? 'Sí' : 'No',
      m2(f.planta),
      f.inclinacion === null ? '-' : `${cantidad(f.inclinacion)}°`,
      m2(f.babeta),
      f.incluido ? m2(f.m2ConMargen) : `(${m2(f.m2ConMargen)})`,
    ];
    doc.setFontSize(8);
    if (!f.incluido) doc.setTextColor(110, 110, 110);
    cols.forEach((c, i) => doc.text(valores[i], c.x, y + 4.3, { align: c.a }));
    doc.setTextColor(0, 0, 0);
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.2);
    doc.line(MX, y + 6.3, ANCHO - MX, y + 6.3);
    y += 6.3;
  }
  doc.setFillColor(236, 236, 236);
  doc.rect(MX, y, UTIL, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Total de los sectores incluidos', MX + 2, y + 4.7);
  doc.text(m2(totalIncluido), ANCHO - MX - 2, y + 4.7, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  y += 12;

  doc.setFontSize(8);
  const textoLeyenda = doc.splitTextToSize(latin1(leyenda), UTIL);
  doc.text(textoLeyenda, MX, y);
  y += textoLeyenda.length * 3.6 + 18;

  if (y > LIMITE - 10) {
    doc.addPage();
    y = 30;
  }
  const responsable = [empresa.responsable, empresa.nombre].filter(Boolean).join(' · ');
  firmas(doc, y, 'Cliente: firma y aclaración', `${responsable}: firma`);

  // Con plano, la foto aérea con los sectores va en una hoja aparte
  if (plano?.imagen && croquis?.imagen) {
    doc.addPage();
    let yf = encabezado(doc, {
      logo,
      numero: modelo.numero,
      titulo: 'Anexo: foto aérea',
      subtitulo: `Fecha ${fechaLarga(modelo.fecha)}`,
    });
    campo(doc, yf, 0, 'CLIENTE', modelo.cliente.nombre);
    campo(doc, yf, 1, 'DIRECCIÓN DE LA OBRA', modelo.direccion);
    yf += 6;
    const alto = (UTIL * croquis.alto) / croquis.ancho;
    doc.addImage(croquis.imagen, 'JPEG', MX, yf, UTIL, alto, 'croquis', 'FAST');
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.3);
    doc.rect(MX, yf, UTIL, alto, 'S');
    yf += alto + 4;
    if (croquis.atribucion) {
      doc.setFontSize(6.5);
      doc.setTextColor(90, 90, 90);
      doc.text(doc.splitTextToSize(latin1(`Imágenes: ${croquis.atribucion}`), UTIL), MX, yf);
      doc.setTextColor(0, 0, 0);
    }
  }
};

/**
 * Arma el PDF y devuelve el documento de jsPDF (doc.output('blob') para compartir, doc.save() para bajar).
 * soloAnexo: solo la hoja del croquis, para imprimirla como anexo del contrato.
 */
export const generarPDF = ({ modelo, tabla, croquis, plano = null, empresa = {}, logo = null, leyenda = '', soloAnexo = false }) => {
  if (!modelo?.completo && !soloAnexo) {
    throw new Error(`Falta completar: ${(modelo?.faltantes || []).join(' ')}`);
  }
  const doc = crearDoc();
  doc.setProperties({
    title: `Presupuesto ${textoNumero(modelo.numero)} - ${modelo.cliente.nombre}`,
    author: empresa.nombre || 'AquaTech Solutions',
  });
  if (!soloAnexo) {
    hojaPresupuesto(doc, { modelo, empresa, logo });
    doc.addPage();
  }
  hojaCroquis(doc, { modelo, tabla, croquis, plano, empresa, logo, leyenda });
  numerarHojas(doc, `${empresa.nombre || ''} · Presupuesto N° ${textoNumero(modelo.numero)} · ${modelo.cliente.nombre}`);
  return doc;
};

/** Nombre de archivo: "Presupuesto-0012-Juan-Perez.pdf" (sin acentos ni espacios). */
export const nombreArchivo = (modelo, soloAnexo = false) => {
  const cliente = (modelo?.cliente?.nombre || 'cliente')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `${soloAnexo ? 'Croquis' : 'Presupuesto'}-${textoNumero(modelo?.numero) || 'sin-numero'}-${cliente || 'cliente'}.pdf`;
};
