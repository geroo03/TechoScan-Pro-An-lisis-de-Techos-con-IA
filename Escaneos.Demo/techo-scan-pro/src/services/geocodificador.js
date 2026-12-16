// Buscador de direcciones con Georef (API del Gobierno de Argentina, datos.gob.ar), el mismo del
// panel de presupuestos. Interpola la altura sobre la cuadra: "Caseros 1191" cae en esa cuadra, no en
// el centro. Nominatim (OpenStreetMap) casi no tiene alturas en Córdoba y mandaba al centro.
// - Hace falta la altura ("Caseros 1191"); lo que va después de la coma filtra la localidad.
// - Primero los resultados del Gran Córdoba, sin repetidos, máximo 5.
// - Resultados en caché en memoria (misma búsqueda = sin pedido nuevo) y 1 pedido por segundo.
import { dentroGranCordoba } from './capasMapa';

export const URL_GEOCODIFICADOR = 'https://apis.datos.gob.ar/georef/api/direcciones';
/** Espera mínima entre pedidos, en milisegundos. */
export const ESPERA_ENTRE_PEDIDOS_MS = 1000;

/** URL del pedido para la calle con altura. Exportada para los tests. */
export const urlBusqueda = (calle) => {
  const params = new URLSearchParams({ direccion: calle, provincia: 'Córdoba', max: '10' });
  return `${URL_GEOCODIFICADOR}?${params.toString()}`;
};

const normalizar = (texto) => String(texto ?? '').trim().replace(/\s+/g, ' ');
const plegar = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Respuesta de Georef → [{ lat, lng, nombre }], filtrada por la localidad pedida y ordenada. */
export const leerRespuesta = (datos, pista = '') => {
  const lugares = (datos?.direcciones || [])
    .filter((d) => Number.isFinite(d?.ubicacion?.lat) && Number.isFinite(d?.ubicacion?.lon))
    .map((d) => {
      const localidad = d.localidad_censal?.nombre || d.departamento?.nombre || '';
      const calle = String(d.nomenclatura || '').split(',')[0];
      return {
        lat: d.ubicacion.lat,
        lng: d.ubicacion.lon,
        nombre: [calle, localidad].filter(Boolean).join(', '),
        donde: plegar(`${localidad} ${d.departamento?.nombre || ''}`),
      };
    });
  const p = plegar(pista).trim();
  const coinciden = p ? lugares.filter((l) => p.split(/\s+/).every((w) => l.donde.includes(w))) : lugares;
  const unicos = new Map();
  for (const l of (coinciden.length ? coinciden : lugares)
    .sort((a, b) => Number(dentroGranCordoba(b.lat, b.lng)) - Number(dentroGranCordoba(a.lat, a.lng)))) {
    if (!unicos.has(l.nombre)) unicos.set(l.nombre, { lat: l.lat, lng: l.lng, nombre: l.nombre });
  }
  return [...unicos.values()].slice(0, 5);
};

/**
 * Crea un buscador con su propia caché y su propio bloqueo entre pedidos.
 * `fetchImpl`, `ahora` y `esperar` se pueden reemplazar en los tests.
 */
export const crearBuscador = ({
  fetchImpl = (...args) => fetch(...args),
  ahora = () => Date.now(),
  esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms)),
} = {}) => {
  const cache = new Map();
  let ultimoPedido = -Infinity;
  let cola = Promise.resolve();

  const pedir = async (texto) => {
    const [calle, ...resto] = texto.split(',').map((s) => s.trim()).filter(Boolean);
    if (!/\d/.test(calle || '')) {
      throw new Error('Poné la calle con la altura, por ejemplo "Caseros 1191". O tocá "Usar mi ubicación" si estás en la obra.');
    }
    const falta = ultimoPedido + ESPERA_ENTRE_PEDIDOS_MS - ahora();
    if (falta > 0) await esperar(falta);
    ultimoPedido = ahora();
    let respuesta;
    try {
      respuesta = await fetchImpl(urlBusqueda(calle), { headers: { Accept: 'application/json' } });
    } catch {
      throw new Error('No se pudo buscar la dirección: revisá la conexión. Podés usar tu ubicación o mover el mapa a mano.');
    }
    if (!respuesta.ok) {
      throw new Error(`El buscador no respondió (error ${respuesta.status}). Probá de nuevo en un rato o mové el mapa a mano.`);
    }
    return leerRespuesta(await respuesta.json(), resto.join(' '));
  };

  /**
   * Busca una dirección en la provincia de Córdoba (primero el Gran Córdoba). Devuelve una lista
   * (vacía si no encontró) de { lat, lng, nombre }. Los pedidos se encolan (1 por segundo).
   */
  const buscarDireccion = (texto) => {
    const clave = normalizar(texto).toLowerCase();
    if (!clave) return Promise.resolve([]);
    if (cache.has(clave)) return cache.get(clave);
    const resultado = cola.then(() => pedir(normalizar(texto)));
    cola = resultado.catch(() => {});
    cache.set(clave, resultado);
    resultado.catch(() => cache.delete(clave)); // los errores no quedan en caché
    return resultado;
  };

  return { buscarDireccion };
};

/** Buscador compartido por toda la app (una sola caché y un solo bloqueo). */
export const { buscarDireccion } = crearBuscador();
