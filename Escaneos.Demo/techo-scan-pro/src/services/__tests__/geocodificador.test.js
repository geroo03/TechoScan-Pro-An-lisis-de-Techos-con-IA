import { describe, expect, it, vi } from 'vitest';
import { ESPERA_ENTRE_PEDIDOS_MS, URL_GEOCODIFICADOR, crearBuscador, urlBusqueda } from '../geocodificador';

const respuestaOk = (datos) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(datos) });
const CASEROS = [{ lat: '-31.4136', lon: '-64.2010', display_name: 'Caseros 1191, Córdoba' }];

// Reloj falso: `esperar` avanza el reloj en vez de dormir
const relojFalso = () => {
  let t = 10_000;
  const esperas = [];
  return {
    ahora: () => t,
    esperar: (ms) => { esperas.push(ms); t += ms; return Promise.resolve(); },
    avanzar: (ms) => { t += ms; },
    esperas,
  };
};

describe('urlBusqueda', () => {
  it('manda los parámetros obligatorios y siempre la caja del Gran Córdoba', () => {
    const url = new URL(urlBusqueda('Caseros 1191, Córdoba'));
    expect(`${url.origin}${url.pathname}`).toBe(URL_GEOCODIFICADOR);
    expect(url.searchParams.get('q')).toBe('Caseros 1191, Córdoba');
    expect(url.searchParams.get('format')).toBe('jsonv2');
    expect(url.searchParams.get('countrycodes')).toBe('ar');
    expect(url.searchParams.get('accept-language')).toBe('es');
    expect(url.searchParams.get('limit')).toBe('5');
    expect(url.searchParams.get('viewbox')).toBe('-64.33,-31.30,-64.05,-31.53');
    expect(url.searchParams.get('bounded')).toBe('1');
  });
});

describe('crearBuscador', () => {
  it('convierte la respuesta a { lat, lng, nombre }', async () => {
    const reloj = relojFalso();
    const { buscarDireccion } = crearBuscador({ fetchImpl: () => respuestaOk(CASEROS), ...reloj });
    expect(await buscarDireccion('Caseros 1191, Córdoba')).toEqual([
      { lat: -31.4136, lng: -64.201, nombre: 'Caseros 1191, Córdoba' },
    ]);
  });

  it('usa la caché para la misma búsqueda (sin importar mayúsculas ni espacios)', async () => {
    const fetchImpl = vi.fn(() => respuestaOk(CASEROS));
    const { buscarDireccion } = crearBuscador({ fetchImpl, ...relojFalso() });
    await buscarDireccion('Caseros 1191, Córdoba');
    await buscarDireccion('  caseros   1191, córdoba ');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('espera 1 s entre pedidos distintos', async () => {
    const reloj = relojFalso();
    const fetchImpl = vi.fn(() => respuestaOk([]));
    const { buscarDireccion } = crearBuscador({ fetchImpl, ...reloj });
    await Promise.all([buscarDireccion('a'), buscarDireccion('b')]);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(reloj.esperas).toEqual([ESPERA_ENTRE_PEDIDOS_MS]);
    reloj.avanzar(5000);
    await buscarDireccion('c');
    expect(reloj.esperas).toHaveLength(1); // pasó más de 1 s: no espera
  });

  it('sin resultados devuelve una lista vacía; texto vacío no hace pedido', async () => {
    const fetchImpl = vi.fn(() => respuestaOk([]));
    const { buscarDireccion } = crearBuscador({ fetchImpl, ...relojFalso() });
    expect(await buscarDireccion('xyz')).toEqual([]);
    expect(await buscarDireccion('   ')).toEqual([]);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('error de red o HTTP: mensaje claro y no queda en caché', async () => {
    const fetchImpl = vi.fn()
      .mockImplementationOnce(() => Promise.reject(new TypeError('Failed to fetch')))
      .mockImplementationOnce(() => Promise.resolve({ ok: false, status: 429 }))
      .mockImplementationOnce(() => respuestaOk(CASEROS));
    const { buscarDireccion } = crearBuscador({ fetchImpl, ...relojFalso() });
    await expect(buscarDireccion('Caseros')).rejects.toThrow(/conexión/);
    await expect(buscarDireccion('Caseros')).rejects.toThrow(/429/);
    expect(await buscarDireccion('Caseros')).toHaveLength(1);
  });
});
