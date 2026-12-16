// Geometría del dibujo de sectores (Etapa 2): funciones puras, sin React ni Leaflet.
// Ojo con el orden: Leaflet usa [lat, lng] y GeoJSON usa [lng, lat].
import area from '@turf/area';
import length from '@turf/length';

const esNumero = (valor) => typeof valor === 'number' && Number.isFinite(valor);

// Acepta un LatLng de Leaflet ({ lat, lng }) o un par [lat, lng]. Devuelve [lat, lng] o null.
const aParLatLng = (punto) => {
  if (Array.isArray(punto)) return esNumero(punto[0]) && esNumero(punto[1]) ? [punto[0], punto[1]] : null;
  if (punto && esNumero(punto.lat) && esNumero(punto.lng)) return [punto.lat, punto.lng];
  return null;
};

const mismoPunto = (a, b) => a[0] === b[0] && a[1] === b[1];

/**
 * Latlngs de Leaflet → GeoJSON Polygon cerrado ({ type: 'Polygon', coordinates: [[[lng, lat], ...]] }).
 * Acepta el anillo exterior suelto ([LatLng, ...]) o el formato de L.Polygon#getLatLngs() ([[LatLng, ...]]):
 * en ese caso usa solo el anillo exterior. Saca puntos repetidos seguidos.
 * Devuelve null si quedan menos de 3 vértices distintos.
 */
export const latLngsAPoligono = (latlngs) => {
  if (!Array.isArray(latlngs)) return null;
  const anillo = Array.isArray(latlngs[0]) && !esNumero(latlngs[0][0]) ? latlngs[0] : latlngs;
  const puntos = [];
  for (const p of anillo) {
    const par = aParLatLng(p);
    if (!par) return null;
    if (puntos.length === 0 || !mismoPunto(puntos[puntos.length - 1], par)) puntos.push(par);
  }
  // Si ya venía cerrado, saco el último para no duplicarlo
  if (puntos.length > 1 && mismoPunto(puntos[0], puntos[puntos.length - 1])) puntos.pop();
  if (puntos.length < 3) return null;
  const coords = puntos.map(([lat, lng]) => [lng, lat]);
  coords.push([...coords[0]]);
  return { type: 'Polygon', coordinates: [coords] };
};

/** true si es un GeoJSON Polygon con un anillo exterior cerrado de al menos 3 vértices. */
export const esPoligonoValido = (poligono) => {
  const anillo = poligono?.type === 'Polygon' && Array.isArray(poligono.coordinates) ? poligono.coordinates[0] : null;
  if (!Array.isArray(anillo) || anillo.length < 4) return false;
  if (!anillo.every((c) => Array.isArray(c) && esNumero(c[0]) && esNumero(c[1]))) return false;
  return mismoPunto(anillo[0], anillo[anillo.length - 1]);
};

/**
 * GeoJSON Polygon → anillo exterior como [[lat, lng], ...] para Leaflet, sin repetir el primer punto.
 * Polígono inválido → [].
 */
export const poligonoALatLngs = (poligono) => {
  if (!esPoligonoValido(poligono)) return [];
  const anillo = poligono.coordinates[0];
  return anillo.slice(0, -1).map(([lng, lat]) => [lat, lng]);
};

/** Área geodésica del polígono en m² (@turf/area). Polígono inválido → 0. */
export const areaPoligonoM2 = (poligono) => (esPoligonoValido(poligono) ? area(poligono) : 0);

/** Perímetro geodésico del anillo exterior en metros (@turf/length). Polígono inválido → 0. */
export const perimetroPoligonoM = (poligono) => {
  if (!esPoligonoValido(poligono)) return 0;
  const borde = { type: 'LineString', coordinates: poligono.coordinates[0] };
  return length(borde, { units: 'meters' });
};
