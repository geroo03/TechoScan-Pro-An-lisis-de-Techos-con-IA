// Buscador de direcciones con Nominatim público (OpenStreetMap).
// Política de uso: https://operations.osmfoundation.org/policies/nominatim/
// - Máximo 1 pedido por segundo: acá se espera lo que falte antes de cada pedido.
// - Prohibido el autocompletado: la interfaz busca solo al apretar "Buscar" o Enter.
// - Resultados en caché en memoria (misma búsqueda = sin pedido nuevo).
// - Atribución ODbL de OpenStreetMap visible junto al buscador.
// Para cambiar de proveedor, cambiá URL_GEOCODIFICADOR y adaptá `buscarDireccion`.

export const URL_GEOCODIFICADOR = 'https://nominatim.openstreetmap.org/search';
/**
 * Caja del Gran Córdoba (oeste, norte, este, sur). Siempre se manda con bounded=1:
 * sin esto "Caseros 1191, Córdoba" devuelve un resultado en Río Cuarto.
 */
export const VIEWBOX_CORDOBA = '-64.33,-31.30,-64.05,-31.53';
/** Espera mínima entre pedidos, en milisegundos. */
export const ESPERA_ENTRE_PEDIDOS_MS = 1000;

/** URL del pedido para un texto. Exportada para los tests. */
export const urlBusqueda = (texto) => {
  const params = new URLSearchParams({
    q: texto,
    format: 'jsonv2',
    countrycodes: 'ar',
    'accept-language': 'es',
    limit: '5',
    viewbox: VIEWBOX_CORDOBA,
    bounded: '1',
  });
  return `${URL_GEOCODIFICADOR}?${params.toString()}`;
};

const normalizar = (texto) => String(texto ?? '').trim().replace(/\s+/g, ' ');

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
    const falta = ultimoPedido + ESPERA_ENTRE_PEDIDOS_MS - ahora();
    if (falta > 0) await esperar(falta);
    ultimoPedido = ahora();
    let respuesta;
    try {
      respuesta = await fetchImpl(urlBusqueda(texto), { headers: { Accept: 'application/json' } });
    } catch {
      throw new Error('No se pudo buscar la dirección: revisá la conexión. Podés mover el mapa a mano.');
    }
    if (!respuesta.ok) {
      throw new Error(`El buscador no respondió (error ${respuesta.status}). Probá de nuevo en un rato o mové el mapa a mano.`);
    }
    const datos = await respuesta.json();
    return (Array.isArray(datos) ? datos : [])
      .map((r) => ({ lat: Number(r.lat), lng: Number(r.lon), nombre: r.display_name || '' }))
      .filter((r) => Number.isFinite(r.lat) && Number.isFinite(r.lng));
  };

  /**
   * Busca una dirección en el Gran Córdoba. Devuelve una lista (vacía si no encontró) de
   * { lat, lng, nombre }. Los pedidos se encolan para respetar 1 por segundo.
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
