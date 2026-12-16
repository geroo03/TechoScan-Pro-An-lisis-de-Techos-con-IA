import { describe, expect, it, vi } from 'vitest';
import { ESPERA_ENTRE_PEDIDOS_MS, URL_GEOCODIFICADOR, crearBuscador, leerRespuesta, urlBusqueda } from '../geocodificador';

const respuestaOk = (datos) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(datos) });
// Georef devuelve la misma calle en varias localidades de la provincia
const CASEROS = { direcciones: [
  { nomenclatura: 'CASEROS 1191, Río Cuarto, Córdoba', ubicacion: { lat: -33.1228, lon: -64.3341 }, localidad_censal: { nombre: 'Río Cuarto' }, departamento: { nombre: 'Río Cuarto' } },
  { nomenclatura: 'CASEROS 1191, Capital, Córdoba', ubicacion: { lat: -31.4135, lon: -64.2011 }, localidad_censal: { nombre: 'Córdoba' }, departamento: { nombre: 'Capital' } },
  { nomenclatura: 'CASEROS 1191, Capital, Córdoba', ubicacion: { lat: -31.4135, lon: -64.2011 }, localidad_censal: { nombre: 'Córdoba' }, departamento: { nombre: 'Capital' } },
] };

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
  it('pide la calle con altura en la provincia de Córdoba', () => {
    const url = new URL(urlBusqueda('Caseros 1191'));
    expect(`${url.origin}${url.pathname}`).toBe(URL_GEOCODIFICADOR);
    expect(url.searchParams.get('direccion')).toBe('Caseros 1191');
    expect(url.searchParams.get('provincia')).toBe('Córdoba');
  });
});

describe('leerRespuesta', () => {
  it('primero el Gran Córdoba y sin repetidos', () => {
    expect(leerRespuesta(CASEROS)).toEqual([
      { lat: -31.4135, lng: -64.2011, nombre: 'CASEROS 1191, Córdoba' },
      { lat: -33.1228, lng: -64.3341, nombre: 'CASEROS 1191, Río Cuarto' },
    ]);
  });
  it('lo que va después de la coma filtra la localidad (sin importar acentos)', () => {
    expect(leerRespuesta(CASEROS, 'rio cuarto').map((r) => r.nombre)).toEqual(['CASEROS 1191, Río Cuarto']);
    expect(leerRespuesta(CASEROS, 'Córdoba')[0].nombre).toBe('CASEROS 1191, Córdoba');
  });
});

describe('crearBuscador', () => {
  it('manda solo la calle y usa la localidad para filtrar', async () => {
    const fetchImpl = vi.fn(() => respuestaOk(CASEROS));
    const { buscarDireccion } = crearBuscador({ fetchImpl, ...relojFalso() });
    expect(await buscarDireccion('Caseros 1191, Córdoba')).toEqual([{ lat: -31.4135, lng: -64.2011, nombre: 'CASEROS 1191, Córdoba' }]);
    expect(new URL(fetchImpl.mock.calls[0][0]).searchParams.get('direccion')).toBe('Caseros 1191');
  });

  it('sin altura avisa y no hace pedido', async () => {
    const fetchImpl = vi.fn(() => respuestaOk(CASEROS));
    const { buscarDireccion } = crearBuscador({ fetchImpl, ...relojFalso() });
    await expect(buscarDireccion('Caseros, Córdoba')).rejects.toThrow(/altura/);
    expect(fetchImpl).not.toHaveBeenCalled();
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
    const fetchImpl = vi.fn(() => respuestaOk({ direcciones: [] }));
    const { buscarDireccion } = crearBuscador({ fetchImpl, ...reloj });
    await Promise.all([buscarDireccion('a 1'), buscarDireccion('b 2')]);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(reloj.esperas).toEqual([ESPERA_ENTRE_PEDIDOS_MS]);
    reloj.avanzar(5000);
    await buscarDireccion('c 3');
    expect(reloj.esperas).toHaveLength(1);
  });

  it('sin resultados devuelve una lista vacía; texto vacío no hace pedido', async () => {
    const fetchImpl = vi.fn(() => respuestaOk({ direcciones: [] }));
    const { buscarDireccion } = crearBuscador({ fetchImpl, ...relojFalso() });
    expect(await buscarDireccion('xyz 123')).toEqual([]);
    expect(await buscarDireccion('   ')).toEqual([]);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('error de red o HTTP: mensaje claro y no queda en caché', async () => {
    const fetchImpl = vi.fn()
      .mockImplementationOnce(() => Promise.reject(new TypeError('Failed to fetch')))
      .mockImplementationOnce(() => Promise.resolve({ ok: false, status: 429 }))
      .mockImplementationOnce(() => respuestaOk(CASEROS));
    const { buscarDireccion } = crearBuscador({ fetchImpl, ...relojFalso() });
    await expect(buscarDireccion('Caseros 1191')).rejects.toThrow(/conexión/);
    await expect(buscarDireccion('Caseros 1191')).rejects.toThrow(/429/);
    expect(await buscarDireccion('Caseros 1191')).toHaveLength(2);
  });
});
