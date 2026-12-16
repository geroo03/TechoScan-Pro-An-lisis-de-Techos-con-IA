// Croquis del área a tratar (Etapa 3): imagen del mapa con los sectores numerados.
// La geometría (proyección, encuadre, teselas, escala) son funciones puras; dibujarCroquis usa canvas.
import { capasBase, capaSegunUbicacion } from './capasMapa';

const TESELA = 256;
const R_TIERRA = 6378137;

/** lat/lng → píxeles del mundo en Web Mercator al zoom z. */
export const proyectar = (lat, lng, z) => {
  const escala = TESELA * 2 ** z;
  const phi = (lat * Math.PI) / 180;
  return {
    x: ((lng + 180) / 360) * escala,
    y: ((1 - Math.log(Math.tan(phi) + 1 / Math.cos(phi)) / Math.PI) / 2) * escala,
  };
};

/** Metros por píxel al zoom z en la latitud lat. */
export const metrosPorPixel = (lat, z) => (2 * Math.PI * R_TIERRA * Math.cos((lat * Math.PI) / 180)) / (TESELA * 2 ** z);

/** Anillo exterior de un GeoJSON Polygon como [[lat, lng], ...] sin repetir el cierre. */
export const anilloLatLng = (poligono) => {
  const coords = poligono?.coordinates?.[0];
  if (!Array.isArray(coords) || coords.length < 4) return null;
  return coords.slice(0, -1).map(([lng, lat]) => [lat, lng]);
};

/**
 * Zoom y centro para que todos los sectores dibujados entren en un lienzo de ancho × alto con
 * `margen` píxeles libres por lado. El zoom puede ser fraccionario (el techo ocupa lo más posible)
 * y no pasa de zoomMax: más cerca, la foto se estira y se ve borrosa. Sin sectores dibujados → null.
 */
export const encuadre = (anillos, ancho, alto, { margen = 60, zoomMax = 21 } = {}) => {
  const puntos = anillos.filter(Boolean).flat();
  if (puntos.length === 0) return null;
  const lats = puntos.map((p) => p[0]);
  const lngs = puntos.map((p) => p[1]);
  const sur = Math.min(...lats);
  const norte = Math.max(...lats);
  const oeste = Math.min(...lngs);
  const este = Math.max(...lngs);
  const a0 = proyectar(norte, oeste, 0);
  const b0 = proyectar(sur, este, 0);
  const escalaX = (ancho - 2 * margen) / Math.max(b0.x - a0.x, 1e-12);
  const escalaY = (alto - 2 * margen) / Math.max(b0.y - a0.y, 1e-12);
  const z = Math.max(1, Math.min(zoomMax, Math.log2(Math.min(escalaX, escalaY))));
  const a = proyectar(norte, oeste, z);
  const b = proyectar(sur, este, z);
  const centro = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  return { z, origen: { x: centro.x - ancho / 2, y: centro.y - alto / 2 }, ancho, alto, latCentro: (sur + norte) / 2 };
};

/** Punto lat/lng → píxel del lienzo según el encuadre. */
export const aLienzo = (lat, lng, enc) => {
  const p = proyectar(lat, lng, enc.z);
  return { x: p.x - enc.origen.x, y: p.y - enc.origen.y };
};

/** Teselas que cubren el lienzo: [{ x, y, z, dx, dy }] (dx, dy = dónde se dibuja cada una). */
export const teselasDelEncuadre = (enc) => {
  const lista = [];
  const x0 = Math.floor(enc.origen.x / TESELA);
  const y0 = Math.floor(enc.origen.y / TESELA);
  const x1 = Math.floor((enc.origen.x + enc.ancho - 1) / TESELA);
  const y1 = Math.floor((enc.origen.y + enc.alto - 1) / TESELA);
  for (let x = x0; x <= x1; x += 1) {
    for (let y = y0; y <= y1; y += 1) {
      lista.push({ x, y, z: enc.z, dx: x * TESELA - enc.origen.x, dy: y * TESELA - enc.origen.y });
    }
  }
  return lista;
};

/** URL de una tesela a partir de la plantilla de la capa ({z}/{x}/{y}). */
export const urlTesela = (plantilla, { x, y, z }) =>
  plantilla.replace('{z}', z).replace('{x}', x).replace('{y}', y).replace('{s}', 'a');

/** Largo "redondo" (1, 2, 5 × 10^n m) de la barra de escala, lo más cerca posible de maxMetros sin pasarse. */
export const largoEscala = (maxMetros) => {
  if (!(maxMetros > 0)) return null;
  const pot = 10 ** Math.floor(Math.log10(maxMetros));
  return [5, 2, 1].map((f) => f * pot).find((v) => v <= maxMetros);
};

/** Centro aproximado de un anillo (promedio de vértices): donde va el número del sector. */
export const centroAnillo = (puntos) => ({
  x: puntos.reduce((a, p) => a + p.x, 0) / puntos.length,
  y: puntos.reduce((a, p) => a + p.y, 0) / puntos.length,
});

/** Atribución en texto plano (sin HTML) para el PDF. */
export const atribucionTexto = (html) => String(html || '').replace(/<[^>]*>/g, '').replace(/&copy;/g, '©').trim();

// ---------- Dibujo en el navegador ----------

const cargarTesela = (url, ms = 8000) =>
  new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const t = setTimeout(() => resolve(null), ms);
    img.onload = () => { clearTimeout(t); resolve(img); };
    img.onerror = () => { clearTimeout(t); resolve(null); };
    img.src = url;
  });

const trama = (ctx, color) => {
  const c = document.createElement('canvas');
  c.width = 12;
  c.height = 12;
  const t = c.getContext('2d');
  t.strokeStyle = color;
  t.lineWidth = 2;
  t.beginPath();
  t.moveTo(0, 12);
  t.lineTo(12, 0);
  t.moveTo(-3, 3);
  t.lineTo(3, -3);
  t.moveTo(9, 15);
  t.lineTo(15, 9);
  t.stroke();
  return ctx.createPattern(c, 'repeat');
};

const dibujarSectores = (ctx, dibujados, enc) => {
  for (const { anillo, indice, incluido } of dibujados) {
    const pts = anillo.map(([lat, lng]) => aLienzo(lat, lng, enc));
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    // Monocromo (como el plano): halo blanco y línea negra, se lee sobre cualquier foto y en blanco y negro
    if (incluido) {
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fill();
    } else {
      ctx.fillStyle = trama(ctx, 'rgba(255,255,255,0.7)');
      ctx.fill();
    }
    ctx.setLineDash(incluido ? [] : [14, 10]);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = incluido ? 11 : 8;
    ctx.stroke();
    ctx.strokeStyle = '#0b0b0c';
    ctx.lineWidth = incluido ? 5 : 4;
    ctx.stroke();
    ctx.setLineDash([]);

    // Número del sector en un círculo blanco con borde negro (se lee en blanco y negro)
    const c = centroAnillo(pts);
    ctx.beginPath();
    ctx.arc(c.x, c.y, 26, 0, 2 * Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#000000';
    ctx.stroke();
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 30px Helvetica, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(indice + 1), c.x, c.y + 1);
  }
};

const dibujarEscalaYNorte = (ctx, enc) => {
  const mpp = metrosPorPixel(enc.latCentro, enc.z);
  const metros = largoEscala(mpp * 240);
  if (metros) {
    const px = metros / mpp;
    const x = 30;
    const y = enc.alto - 36;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(x - 12, y - 34, px + 24, 52);
    ctx.fillStyle = '#000000';
    ctx.fillRect(x, y, px, 8);
    ctx.font = 'bold 24px Helvetica, Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`${metros} m`, x, y - 4);
  }
  // Norte
  const nx = enc.ancho - 50;
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(nx - 28, 16, 56, 80);
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.moveTo(nx, 24);
  ctx.lineTo(nx + 16, 62);
  ctx.lineTo(nx - 16, 62);
  ctx.closePath();
  ctx.fill();
  ctx.font = 'bold 24px Helvetica, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('N', nx, 66);
};

/**
 * Dibuja el croquis. Devuelve { imagen (data URL JPEG), conFoto, atribucion, sinDibujo } o null si no
 * hay ningún sector dibujado en el mapa. Si la foto no carga (sin conexión, CORS), dibuja los sectores
 * sobre blanco y conFoto queda en false.
 */
export const dibujarCroquis = async ({ sectores = [], ubicacion, claveEsri, ancho = 1600, alto = 1000 }) => {
  const dibujados = sectores
    .map((s, indice) => ({ anillo: anilloLatLng(s.poligono), indice, incluido: s.incluido === true }))
    .filter((d) => d.anillo);
  const sinDibujo = sectores.length - dibujados.length;
  const enc = encuadre(dibujados.map((d) => d.anillo), ancho, alto);
  if (!enc) return null;

  const [lat, lng] = dibujados[0].anillo[0];
  const idCapa = capaSegunUbicacion(ubicacion?.lat ?? lat, ubicacion?.lng ?? lng, Boolean(claveEsri));
  const capa = capasBase(claveEsri).find((c) => c.id === idCapa);
  // Más allá del zoom nativo se pide la tesela del zoom nativo y se estira
  const zFoto = Math.min(Math.floor(enc.z), capa.maxNativeZoom);
  const factor = 2 ** (enc.z - zFoto);
  const encFoto = {
    ...enc,
    z: zFoto,
    origen: { x: enc.origen.x / factor, y: enc.origen.y / factor },
    ancho: enc.ancho / factor,
    alto: enc.alto / factor,
  };

  const lienzo = document.createElement('canvas');
  lienzo.width = ancho;
  lienzo.height = alto;
  const ctx = lienzo.getContext('2d');

  const pintar = (imagenes) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, ancho, alto);
    for (const { img, dx, dy } of imagenes) ctx.drawImage(img, dx * factor, dy * factor, TESELA * factor, TESELA * factor);
    // Aclara la foto para que los sectores y la impresión en blanco y negro se lean bien
    if (imagenes.length) {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(0, 0, ancho, alto);
    }
    dibujarSectores(ctx, dibujados, enc);
    dibujarEscalaYNorte(ctx, enc);
  };

  const teselas = teselasDelEncuadre(encFoto);
  const imagenes = (await Promise.all(teselas.map(async (t) => ({ ...t, img: await cargarTesela(urlTesela(capa.url, t)) }))))
    .filter((t) => t.img);

  let imagen;
  let conFoto = imagenes.length > 0;
  try {
    pintar(imagenes);
    imagen = lienzo.toDataURL('image/jpeg', 0.85);
  } catch {
    // Canvas "contaminado" (la capa no mandó CORS): se dibuja sin foto
    conFoto = false;
    pintar([]);
    imagen = lienzo.toDataURL('image/jpeg', 0.85);
  }
  return {
    imagen,
    ancho,
    alto,
    conFoto,
    atribucion: conFoto ? atribucionTexto(capa.atribucion) : '',
    sinDibujo,
  };
};
