// Plano aproximado del techo con estilo de plano de arquitectura (el mismo del panel de presupuestos
// de AquaTech): grilla, rayado del área a impermeabilizar, parapetos con doble línea, cotas de cada
// lado, norte, escala gráfica, referencias y rótulo. Monocromo, para imprimir en blanco y negro.
// formasPlano es pura (se prueba); dibujarPlano usa canvas.
import { anilloLatLng } from './croquis';
import { MARGEN_POR_DEFECTO, m2APresupuestar } from './medicion';

const R_TIERRA = 6371008.8;

/**
 * Sectores → formas en metros (x hacia el este, y hacia el norte).
 * Los dibujados mantienen su posición real; los medidos a mano van como rectángulos a la derecha,
 * separados en proporción al tamaño para que entren las cotas.
 * Cada forma: { n, nombre, incluido, puntos, lados, m2, dibujado, parapeto }.
 */
export const formasPlano = (sectores = [], margen = MARGEN_POR_DEFECTO) => {
  const conArea = sectores
    .map((sector, i) => ({ sector, n: i + 1, anillo: anilloLatLng(sector.poligono) }))
    .filter(({ sector, anillo }) => anillo || (Number(sector.areaPlantaM2) > 0));
  const todos = conArea.flatMap((c) => c.anillo || []);
  const lat0 = todos.length ? todos.reduce((a, p) => a + p[0], 0) / todos.length : 0;
  const lng0 = todos.length ? todos.reduce((a, p) => a + p[1], 0) / todos.length : 0;
  const k = Math.cos((lat0 * Math.PI) / 180);
  const aMetros = ([lat, lng]) => [((lng - lng0) * Math.PI / 180) * R_TIERRA * k, ((lat - lat0) * Math.PI / 180) * R_TIERRA];

  const dibujados = conArea.filter((c) => c.anillo).map((c) => ({ ...c, puntos: c.anillo.map(aMetros) }));
  const xs = dibujados.flatMap((d) => d.puntos.map((p) => p[0]));
  const ys = dibujados.flatMap((d) => d.puntos.map((p) => p[1]));
  const medidaManual = (s) => {
    const largo = Number(s.manual?.largoM) || Math.sqrt(Number(s.areaPlantaM2));
    const ancho = Number(s.manual?.anchoM) || Number(s.areaPlantaM2) / largo;
    return [largo, ancho];
  };
  const tamanos = conArea.map(({ sector, anillo }) => (anillo ? 0 : Math.max(...medidaManual(sector))));
  if (xs.length) tamanos.push(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const separacion = Math.max(3, Math.max(...tamanos, 0) * 0.25);
  let x = xs.length ? Math.max(...xs) + separacion : 0;
  const arriba = ys.length ? Math.max(...ys) : 0;

  return conArea.map(({ sector, n }) => {
    const d = dibujados.find((w) => w.n === n);
    let puntos;
    if (d) puntos = d.puntos;
    else {
      const [l, a] = medidaManual(sector);
      puntos = [[x, arriba], [x + l, arriba], [x + l, arriba - a], [x, arriba - a]];
      x += l + separacion;
    }
    const lados = puntos.map((p, i) => {
      const q = puntos[(i + 1) % puntos.length];
      return Math.hypot(q[0] - p[0], q[1] - p[1]);
    });
    return {
      n,
      nombre: String(sector.nombre || '').trim() || `Sector ${n}`,
      incluido: sector.incluido === true,
      puntos,
      lados,
      m2: m2APresupuestar(sector, margen),
      dibujado: Boolean(d),
      parapeto: Number(sector.perimetroConParapetoM) > 0 && Number(sector.altoBabetaM) > 0,
    };
  });
};

/** Área con signo de un anillo (en pantalla, con y hacia abajo: positiva = sentido horario). */
export const areaConSigno = (p) => p.reduce((a, q, i) => {
  const r = p[(i + 1) % p.length];
  return a + q[0] * r[1] - r[0] * q[1];
}, 0) / 2;

const dentro = (p, [x, y]) => {
  let ok = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i, i += 1) {
    if ((p[i][1] > y) !== (p[j][1] > y) && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) ok = !ok;
  }
  return ok;
};

/** Distancia al borde más cercano (negativa si el punto está afuera). */
export const distanciaBorde = (p, q) => {
  let d = Infinity;
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    d = Math.min(d, Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy));
  });
  return dentro(p, q) ? d : -d;
};

/** Punto de adentro más lejos de los bordes: donde va la etiqueta (en una L no cae en la esquina). */
export const puntoInterior = (p) => {
  const xs = p.map((q) => q[0]);
  const ys = p.map((q) => q[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  let mejor = null;
  let mejorD = 0;
  for (let i = 1; i < 48; i += 1) {
    for (let j = 1; j < 48; j += 1) {
      const q = [x0 + ((x1 - x0) * i) / 48, y0 + ((y1 - y0) * j) / 48];
      const d = distanciaBorde(p, q);
      if (d > mejorD) { mejorD = d; mejor = q; }
    }
  }
  return mejor;
};

// ---------- Dibujo en el navegador ----------

const TINTA = '#0b0b0c';
const GRAFITO = '#3a3a3f';
const GRIS = '#6e6e75';
const LINEA = '#d4d4d8';
const GRILLA = '#ececee';
const ANCHO = 2400;
const ALTO = 1600;
const FRANJA = 300; // abajo: referencias y rótulo
const MARCO = 28;
const SANS = 'Inter, "Inter Variable", Helvetica, Arial, sans-serif';
const TITULOS = 'Montserrat, "Montserrat Variable", Helvetica, Arial, sans-serif';

const numero = (n, d = 1) => n.toLocaleString('es-AR', { maximumFractionDigits: d });

/** Anillo desplazado hacia adentro `d` píxeles (para la segunda línea del parapeto). */
const haciaAdentro = (p, d) => {
  const s = Math.sign(areaConSigno(p)) || 1;
  const rectas = p.map((a, i) => {
    const b = p[(i + 1) % p.length];
    const largo = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nrm = [(-(b[1] - a[1]) / largo) * s, ((b[0] - a[0]) / largo) * s];
    return [[a[0] + nrm[0] * d, a[1] + nrm[1] * d], [b[0] + nrm[0] * d, b[1] + nrm[1] * d]];
  });
  return rectas.map((r, i) => {
    const [p1, p2] = rectas[(i + rectas.length - 1) % rectas.length];
    const [p3, p4] = r;
    const den = (p1[0] - p2[0]) * (p3[1] - p4[1]) - (p1[1] - p2[1]) * (p3[0] - p4[0]);
    if (Math.abs(den) < 1e-9) return r[0];
    const t = ((p1[0] - p3[0]) * (p3[1] - p4[1]) - (p1[1] - p3[1]) * (p3[0] - p4[0])) / den;
    return [p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1])];
  });
};

const rayado = (ctx) => {
  const c = document.createElement('canvas');
  c.width = 22;
  c.height = 22;
  const t = c.getContext('2d');
  t.strokeStyle = '#9a9aa1';
  t.lineWidth = 1.6;
  t.beginPath();
  t.moveTo(0, 22); t.lineTo(22, 0);
  t.moveTo(-6, 6); t.lineTo(6, -6);
  t.moveTo(16, 28); t.lineTo(28, 16);
  t.stroke();
  return ctx.createPattern(c, 'repeat');
};

const trazar = (ctx, p) => {
  ctx.beginPath();
  p.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
  ctx.closePath();
};

/** Cota de un lado: línea de medida paralela, líneas de extensión, marcas a 45° y el valor. */
const cota = (ctx, a, b, signo, metros, separacion) => {
  const largo = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (largo < 70) return;
  const n = [((b[1] - a[1]) / largo) * signo, (-(b[0] - a[0]) / largo) * signo]; // hacia afuera
  const A = [a[0] + n[0] * separacion, a[1] + n[1] * separacion];
  const B = [b[0] + n[0] * separacion, b[1] + n[1] * separacion];
  ctx.strokeStyle = GRAFITO;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(a[0] + n[0] * 10, a[1] + n[1] * 10); ctx.lineTo(A[0] + n[0] * 14, A[1] + n[1] * 14);
  ctx.moveTo(b[0] + n[0] * 10, b[1] + n[1] * 10); ctx.lineTo(B[0] + n[0] * 14, B[1] + n[1] * 14);
  ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]);
  ctx.stroke();
  const u = [(b[0] - a[0]) / largo, (b[1] - a[1]) / largo];
  const marca = [(u[0] + n[0]) * 9, (u[1] + n[1]) * 9];
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  for (const P of [A, B]) { ctx.moveTo(P[0] - marca[0], P[1] - marca[1]); ctx.lineTo(P[0] + marca[0], P[1] + marca[1]); }
  ctx.stroke();
  let angulo = Math.atan2(b[1] - a[1], b[0] - a[0]);
  if (angulo > Math.PI / 2) angulo -= Math.PI;
  if (angulo < -Math.PI / 2) angulo += Math.PI;
  ctx.save();
  ctx.translate((A[0] + B[0]) / 2 + n[0] * 22, (A[1] + B[1]) / 2 + n[1] * 22);
  ctx.rotate(angulo);
  ctx.font = `600 30px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const texto = `${metros.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m`;
  const ancho = ctx.measureText(texto).width + 16;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-ancho / 2, -20, ancho, 40);
  ctx.fillStyle = TINTA;
  ctx.fillText(texto, 0, 1);
  ctx.restore();
};

/** La "Λ" del logo de AquaTech, en una caja de `lado` × `lado`. */
const logoMarca = (ctx, x, y, lado) => {
  const s = lado / 40;
  ctx.fillStyle = TINTA;
  trazar(ctx, [[20, 4], [37, 36], [28.6, 36], [20, 19.6], [11.4, 36], [3, 36]].map(([px, py]) => [x + px * s, y + py * s]));
  ctx.fill();
};

/**
 * Dibuja el plano. datos: { cliente, direccion, numero, fecha }.
 * Devuelve { imagen (PNG en data URL), ancho, alto } o null si no hay sectores con medidas.
 */
export const dibujarPlano = async ({ sectores = [], margen = MARGEN_POR_DEFECTO, datos = {} }) => {
  const formas = formasPlano(sectores, margen);
  if (!formas.length || typeof document === 'undefined') return null;
  try {
    await Promise.all([document.fonts?.load(`600 30px ${SANS}`), document.fonts?.load(`700 40px ${TITULOS}`)]);
  } catch { /* sigue con Helvetica */ }

  const lienzo = document.createElement('canvas');
  lienzo.width = ANCHO;
  lienzo.height = ALTO;
  const ctx = lienzo.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, ANCHO, ALTO);

  const area = { x: MARCO + 20, y: MARCO + 20, w: ANCHO - 2 * MARCO - 40, h: ALTO - 2 * MARCO - FRANJA - 40 };
  const pad = 150;
  const xs = formas.flatMap((f) => f.puntos.map((p) => p[0]));
  const ys = formas.flatMap((f) => f.puntos.map((p) => p[1]));
  const minX = Math.min(...xs);
  const maxY = Math.max(...ys);
  const wm = Math.max(Math.max(...xs) - minX, 1);
  const hm = Math.max(maxY - Math.min(...ys), 1);
  const padAbajo = pad + 70; // abajo va la escala gráfica: que no la pise la última cota
  const escala = Math.min((area.w - 2 * pad) / wm, (area.h - pad - padAbajo) / hm, 220); // px por metro
  const ox = area.x + (area.w - wm * escala) / 2;
  const oy = area.y + pad + (area.h - pad - padAbajo - hm * escala) / 2;
  const aPx = ([x, y]) => [ox + (x - minX) * escala, oy + (maxY - y) * escala];

  // Grilla de 1, 2, 5, 10 o 20 m
  const paso = [1, 2, 5, 10, 20].find((m) => m * escala >= 60) ?? 50;
  ctx.save();
  ctx.beginPath();
  ctx.rect(area.x, area.y, area.w, area.h);
  ctx.clip();
  ctx.strokeStyle = GRILLA;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let gx = Math.floor((minX - (ox - area.x) / escala) / paso) * paso; ox + (gx - minX) * escala <= area.x + area.w; gx += paso) {
    const x = ox + (gx - minX) * escala;
    ctx.moveTo(x, area.y); ctx.lineTo(x, area.y + area.h);
  }
  for (let gy = Math.ceil((maxY + (oy - area.y) / escala) / paso) * paso; oy + (maxY - gy) * escala <= area.y + area.h; gy -= paso) {
    const y = oy + (maxY - gy) * escala;
    ctx.moveTo(area.x, y); ctx.lineTo(area.x + area.w, y);
  }
  ctx.stroke();
  ctx.restore();

  const trama = rayado(ctx);
  const enPx = formas.map((f) => ({ f, px: f.puntos.map(aPx) }));

  // Sectores
  for (const { f, px } of enPx) {
    trazar(ctx, px);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    if (f.incluido) {
      ctx.fillStyle = trama;
      ctx.fill();
      ctx.setLineDash([]);
      ctx.strokeStyle = TINTA;
      ctx.lineWidth = 7;
      ctx.lineJoin = 'miter';
      ctx.stroke();
      if (f.parapeto) {
        trazar(ctx, haciaAdentro(px, Math.max(0.15 * escala, 9)));
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    } else {
      ctx.setLineDash([18, 12]);
      ctx.strokeStyle = GRIS;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Cotas
  for (const { f, px } of enPx) {
    const signo = Math.sign(areaConSigno(px)) || 1;
    px.forEach((a, i) => cota(ctx, a, px[(i + 1) % px.length], signo, f.lados[i], 58));
  }

  // Etiquetas
  for (const { f, px } of enPx) {
    const centro = puntoInterior(px) ?? [px.reduce((a, p) => a + p[0], 0) / px.length, px.reduce((a, p) => a + p[1], 0) / px.length];
    let [cx, cy] = centro;
    const sub = f.incluido ? (f.m2 !== null ? `${numero(f.m2)} m²` : '') : 'No incluido';
    ctx.font = `700 34px ${SANS}`;
    const w1 = ctx.measureText(f.nombre).width;
    ctx.font = `600 30px ${SANS}`;
    const w2 = ctx.measureText(sub).width;
    const bw = Math.max(w1, w2) + 120;
    const bh = 104;
    const entra = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]]
      .every(([kx, ky]) => distanciaBorde(px, [cx + (kx * (bw + 24)) / 2, cy + (ky * (bh + 24)) / 2]) > 0);
    if (!entra) {
      const xsP = px.map((p) => p[0]);
      cx = (Math.min(...xsP) + Math.max(...xsP)) / 2;
      cy = Math.max(...px.map((p) => p[1])) + 58 + 40 + bh / 2;
    }
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = TINTA;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(cx - bw / 2, cy - bh / 2, bw, bh, 14);
    else ctx.rect(cx - bw / 2, cy - bh / 2, bw, bh);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = f.incluido ? TINTA : '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - bw / 2 + 44, cy, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = f.incluido ? '#ffffff' : TINTA;
    ctx.font = `700 26px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(f.n), cx - bw / 2 + 44, cy + 1);
    ctx.textAlign = 'left';
    ctx.fillStyle = TINTA;
    ctx.font = `700 34px ${SANS}`;
    ctx.fillText(f.nombre, cx - bw / 2 + 84, cy - 18);
    ctx.fillStyle = f.incluido ? GRAFITO : GRIS;
    ctx.font = `600 30px ${SANS}`;
    ctx.fillText(sub, cx - bw / 2 + 84, cy + 22);
  }

  // Norte
  const nx = area.x + area.w - 70;
  const ny = area.y + 40;
  ctx.strokeStyle = TINTA;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(nx, ny + 56, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = TINTA;
  trazar(ctx, [[nx, ny + 14], [nx + 22, ny + 86], [nx, ny + 70], [nx - 22, ny + 86]]);
  ctx.fill();
  ctx.font = `700 32px ${TITULOS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('N', nx, ny + 2);

  // Escala gráfica: 4 tramos alternados
  const objetivo = (area.w * 0.22) / escala;
  const pot = 10 ** Math.floor(Math.log10(objetivo));
  const total = [5, 2, 1].map((f) => f * pot).find((v) => v <= objetivo) ?? pot;
  const tramo = (total / 4) * escala;
  const sx = area.x + 30;
  const sy = area.y + area.h - 40;
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = i % 2 ? '#ffffff' : TINTA;
    ctx.fillRect(sx + i * tramo, sy, tramo, 14);
    ctx.strokeRect(sx + i * tramo, sy, tramo, 14);
  }
  ctx.fillStyle = TINTA;
  ctx.font = `600 26px ${SANS}`;
  ctx.textBaseline = 'bottom';
  ctx.fillText('0', sx, sy - 8);
  ctx.fillText(numero(total / 2), sx + 2 * tramo, sy - 8);
  ctx.fillText(`${numero(total)} m`, sx + 4 * tramo, sy - 8);

  // Marco, franja y rótulo
  ctx.strokeStyle = TINTA;
  ctx.lineWidth = 5;
  ctx.strokeRect(MARCO, MARCO, ANCHO - 2 * MARCO, ALTO - 2 * MARCO);
  const fy = ALTO - MARCO - FRANJA;
  const rx = ANCHO - MARCO - 1000;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(MARCO, fy); ctx.lineTo(ANCHO - MARCO, fy);
  ctx.moveTo(rx, fy); ctx.lineTo(rx, ALTO - MARCO);
  ctx.stroke();

  // Referencias
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = GRIS;
  ctx.font = `700 24px ${SANS}`;
  ctx.fillText('REFERENCIAS', MARCO + 40, fy + 46);
  const refs = [
    ['Área a impermeabilizar', (x, y) => { ctx.fillStyle = trama; ctx.fillRect(x, y - 22, 80, 44); ctx.strokeStyle = TINTA; ctx.lineWidth = 5; ctx.strokeRect(x, y - 22, 80, 44); }],
    ['Parapeto (lleva babeta)', (x, y) => {
      ctx.strokeStyle = TINTA;
      ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x + 80, y - 8); ctx.stroke();
      ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.lineTo(x + 80, y + 8); ctx.stroke();
    }],
    ['No incluido en el trabajo', (x, y) => { ctx.strokeStyle = GRIS; ctx.lineWidth = 4; ctx.setLineDash([14, 10]); ctx.strokeRect(x, y - 22, 80, 44); ctx.setLineDash([]); }],
  ];
  refs.forEach(([texto, dibujar], i) => {
    const y = fy + 112 + i * 64;
    dibujar(MARCO + 40, y);
    ctx.fillStyle = GRAFITO;
    ctx.font = `500 28px ${SANS}`;
    ctx.fillText(texto, MARCO + 150, y);
  });
  const totalM2 = formas.filter((f) => f.incluido).reduce((a, f) => a + (f.m2 ?? 0), 0);
  ctx.fillStyle = TINTA;
  ctx.font = `700 30px ${SANS}`;
  ctx.fillText(`Total a impermeabilizar: ${numero(totalM2)} m²`, MARCO + 560, fy + 112);
  ctx.fillStyle = GRIS;
  ctx.font = `500 24px ${SANS}`;
  ctx.fillText(`Incluye babetas y ${Math.round((Number.isFinite(margen) ? margen : MARGEN_POR_DEFECTO) * 100)}% de margen.`, MARCO + 560, fy + 152);
  ctx.fillText('Medidas aproximadas, sobre foto aérea o', MARCO + 560, fy + 200);
  ctx.fillText('tomadas en obra. Se verifican al empezar.', MARCO + 560, fy + 232);

  const tx = rx + 36;
  logoMarca(ctx, tx, fy + 30, 74);
  ctx.fillStyle = TINTA;
  ctx.textBaseline = 'alphabetic';
  ctx.font = `800 40px ${TITULOS}`;
  ctx.fillText('AQUATECH', tx + 92, fy + 72);
  ctx.fillStyle = GRIS;
  ctx.font = `600 20px ${SANS}`;
  ctx.fillText('SOLUTIONS · IMPERMEABILIZACIONES', tx + 94, fy + 100);
  ctx.textAlign = 'right';
  ctx.fillStyle = TINTA;
  ctx.font = `800 34px ${TITULOS}`;
  ctx.fillText('PLANO DEL TECHO', ANCHO - MARCO - 36, fy + 72);
  ctx.fillStyle = GRIS;
  ctx.font = `600 22px ${SANS}`;
  ctx.fillText('APROXIMADO · ESCALA GRÁFICA', ANCHO - MARCO - 36, fy + 100);
  ctx.strokeStyle = LINEA;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(rx, fy + 128); ctx.lineTo(ANCHO - MARCO, fy + 128);
  ctx.moveTo(rx, fy + 214); ctx.lineTo(ANCHO - MARCO, fy + 214);
  ctx.moveTo(rx + 560, fy + 214); ctx.lineTo(rx + 560, ALTO - MARCO);
  ctx.stroke();
  const celda = (etiqueta, valor, x, y, maximo) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = GRIS;
    ctx.font = `700 18px ${SANS}`;
    ctx.fillText(etiqueta, x, y);
    ctx.fillStyle = TINTA;
    ctx.font = `600 28px ${SANS}`;
    let v = String(valor || '—');
    while (ctx.measureText(v).width > maximo && v.length > 4) v = `${v.slice(0, -2)}…`;
    ctx.fillText(v, x, y + 36);
  };
  celda('CLIENTE', datos.cliente, tx, fy + 158, 440);
  celda('DIRECCIÓN DE LA OBRA', datos.direccion, tx + 470, fy + 158, 470);
  celda('PRESUPUESTO N°', datos.numero, tx, fy + 244, 500);
  celda('FECHA', datos.fecha, tx + 560, fy + 244, 380);

  return { imagen: lienzo.toDataURL('image/png'), ancho: ANCHO, alto: ALTO };
};
