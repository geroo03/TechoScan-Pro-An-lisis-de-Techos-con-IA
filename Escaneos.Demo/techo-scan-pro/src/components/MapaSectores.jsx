// Mapa para dibujar los sectores del techo sobre la foto aérea (Etapa 2 del medidor).
// Se carga con React.lazy desde MedidorSectores: geoman y turf no van en el bundle inicial.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from './leafletGlobal';
import '@geoman-io/leaflet-geoman-free';
import '@geoman-io/leaflet-geoman-free/dist/leaflet-geoman.css';
import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, WMSTileLayer, useMap, useMapEvents } from 'react-leaflet';
import Button from './Button';
import { areaPoligonoM2, latLngsAPoligono, perimetroPoligonoM, poligonoALatLngs } from '../services/geo';
import { actualizarDibujo, agregarDibujo, aModoManual, colorSector } from '../services/sectoresDibujo';
import { CAPA_PARCELAS, ZOOM_MAXIMO, capaSegunUbicacion, capasBase, dentroGranCordoba } from '../services/capasMapa';
import { buscarDireccion } from '../services/geocodificador';

const CENTRO_POR_DEFECTO = { lat: -31.4201, lng: -64.1888 }; // Córdoba
const ZOOM_INICIAL = 19;
const ESPERA_BOTON_BUSCAR_MS = 1000;

const medidasDe = (poligono) => ({ areaM2: areaPoligonoM2(poligono), perimetroM: perimetroPoligonoM(poligono) });

const estiloSector = (indice, incluido) => {
  const color = colorSector(indice, incluido);
  return incluido
    ? { color, weight: 3, fillColor: color, fillOpacity: 0.35, dashArray: null }
    : { color, weight: 2, fillColor: color, fillOpacity: 0.12, dashArray: '6 6' };
};

const etiquetaSector = (numero, indice, incluido) =>
  `<span class="etiqueta-sector__numero" style="background:${colorSector(indice, incluido)}">${numero}</span>`;

const mismoPoligono = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Dibuja los polígonos de los sectores (Leaflet a mano, no componentes de react-leaflet: así geoman
 * edita las mismas capas sin que React las pise). El estado (`sectores`) manda.
 */
const CapaSectores = ({ sectores, onEditar, onBorrar }) => {
  const map = useMap();
  const registro = useRef(new Map());
  const callbacks = useRef({ onEditar, onBorrar });
  callbacks.current = { onEditar, onBorrar };

  // Borrado con geoman: avisa qué sector perdió el dibujo
  useEffect(() => {
    const alBorrar = (e) => {
      const id = e.layer?._sectorId;
      if (id) callbacks.current.onBorrar(id);
    };
    map.on('pm:remove', alBorrar);
    return () => map.off('pm:remove', alBorrar);
  }, [map]);

  useEffect(() => {
    const capas = registro.current;
    const vistos = new Set();
    sectores.forEach((s, i) => {
      const latlngs = s.poligono ? poligonoALatLngs(s.poligono) : [];
      if (latlngs.length === 0) return;
      vistos.add(s.id);
      const estilo = estiloSector(i, s.incluido);
      const etiqueta = etiquetaSector(i + 1, i, s.incluido);
      let capa = capas.get(s.id);
      if (!capa || !map.hasLayer(capa)) {
        capa = L.polygon(latlngs, estilo);
        capa._sectorId = s.id;
        capa.on('pm:edit', () => callbacks.current.onEditar(s.id, capa.getLatLngs()));
        capa.bindTooltip(etiqueta, { permanent: true, direction: 'center', className: 'etiqueta-sector', interactive: false });
        capa.addTo(map);
        capas.set(s.id, capa);
      } else {
        // Solo se reemplazan los vértices si cambiaron desde afuera (no después de editarlos acá)
        if (!mismoPoligono(latLngsAPoligono(capa.getLatLngs()), s.poligono)) capa.setLatLngs(latlngs);
        capa.setStyle(estilo);
        capa.setTooltipContent(etiqueta);
      }
    });
    capas.forEach((capa, id) => {
      if (!vistos.has(id)) {
        map.removeLayer(capa);
        capas.delete(id);
      }
    });
  }, [map, sectores]);

  useEffect(() => () => {
    registro.current.forEach((capa) => map.removeLayer(capa));
    registro.current.clear();
  }, [map]);

  return null;
};

/** Modos de geoman (dibujar, editar vértices, borrar) manejados desde los botones grandes. */
const ControlDibujo = ({ modo, setModo, onCrear, controlRef }) => {
  const map = useMap();
  const modoRef = useRef(modo);
  modoRef.current = modo;
  const onCrearRef = useRef(onCrear);
  onCrearRef.current = onCrear;

  useEffect(() => {
    map.pm.setLang('es');
    map.pm.setGlobalOptions({
      allowSelfIntersection: false,
      snappable: true,
      snapDistance: 15,
      templineStyle: { color: '#facc15', weight: 3 },
      hintlineStyle: { color: '#facc15', weight: 2, dashArray: '5 5' },
      pathOptions: { color: '#facc15', weight: 3, fillOpacity: 0.2 },
    });
    const alCrear = (e) => {
      const latlngs = e.layer.getLatLngs();
      map.removeLayer(e.layer); // el polígono definitivo lo dibuja CapaSectores desde el estado
      onCrearRef.current(latlngs);
      setModo(null);
    };
    // Si geoman termina el dibujo por su cuenta (Esc), el botón vuelve a "Dibujar sector"
    const alTerminar = () => {
      if (modoRef.current === 'dibujar' && !map.pm.Draw.getActiveShape()) setModo(null);
    };
    map.on('pm:create', alCrear);
    map.on('pm:drawend', alTerminar);
    controlRef.current = { cerrarFigura: () => map.pm.finishDraw() };
    return () => {
      map.off('pm:create', alCrear);
      map.off('pm:drawend', alTerminar);
    };
  }, [map, setModo, controlRef]);

  useEffect(() => {
    const pm = map.pm;
    pm.disableDraw();
    if (pm.globalEditModeEnabled()) pm.disableGlobalEditMode();
    if (pm.globalRemovalModeEnabled()) pm.disableGlobalRemovalMode();
    if (modo === 'dibujar') pm.enableDraw('Polygon', { finishOn: null });
    if (modo === 'editar') pm.enableGlobalEditMode({ allowSelfIntersection: false });
    if (modo === 'borrar') pm.enableGlobalRemovalMode();
  }, [map, modo]);

  return null;
};

/** Guarda el centro del mapa en la ubicación del proyecto cuando el usuario lo mueve o busca. */
const SeguirCentro = ({ onMover }) => {
  const onMoverRef = useRef(onMover);
  onMoverRef.current = onMover;
  useMapEvents({
    moveend: (e) => {
      const c = e.target.getCenter();
      onMoverRef.current({ lat: Math.round(c.lat * 1e6) / 1e6, lng: Math.round(c.lng * 1e6) / 1e6 });
    },
  });
  return null;
};

/** Guarda la instancia del mapa para el buscador (que está fuera del MapContainer). */
const GuardarMapa = ({ mapaRef }) => {
  const map = useMap();
  useEffect(() => { mapaRef.current = map; }, [map, mapaRef]);
  return null;
};

const claseBotonCapa = (activo) => `min-h-11 px-3 rounded-lg text-sm font-semibold transition-colors ${
  activo ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'text-slate-700 dark:text-slate-200'
}`;

const MapaSectores = ({ sectores, onChange, crearSector, ubicacion, onUbicacionChange, textoBusqueda = '' }) => {
  const claveEsri = import.meta.env.VITE_ESRI_API_KEY;
  const capas = useMemo(() => capasBase(claveEsri), [claveEsri]);
  const [centroInicial] = useState(() => {
    const lat = Number(ubicacion?.lat);
    const lng = Number(ubicacion?.lng);
    return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : CENTRO_POR_DEFECTO;
  });
  const [capaId, setCapaId] = useState(() => capaSegunUbicacion(centroInicial.lat, centroInicial.lng, Boolean(claveEsri)));
  const [verParcelas, setVerParcelas] = useState(true);
  const [modo, setModo] = useState(null);
  const [centro, setCentro] = useState(centroInicial);
  const [busqueda, setBusqueda] = useState(textoBusqueda);
  const [buscando, setBuscando] = useState(false);
  const [bloqueado, setBloqueado] = useState(false);
  const [mensaje, setMensaje] = useState(null); // { tipo: 'ok' | 'error', texto }
  const [ubicando, setUbicando] = useState(false);
  const [opciones, setOpciones] = useState([]); // otras coincidencias de la búsqueda
  const [teselas, setTeselas] = useState({ cargadas: 0, errores: 0 });
  const mapaRef = useRef(null);
  const controlRef = useRef(null);
  const sectoresRef = useRef(sectores);
  sectoresRef.current = sectores;

  const capa = capas.find((c) => c.id === capaId) || capas[0];
  const hayDibujos = sectores.some((s) => s.poligono);

  useEffect(() => { setTeselas({ cargadas: 0, errores: 0 }); }, [capaId]);

  const alCrear = (latlngs) => {
    const poligono = latLngsAPoligono(latlngs);
    if (!poligono) return;
    onChange(agregarDibujo(sectoresRef.current, poligono, medidasDe(poligono), crearSector).sectores);
  };

  const alEditar = (id, latlngs) => {
    const poligono = latLngsAPoligono(latlngs);
    const lista = sectoresRef.current;
    onChange(poligono
      ? actualizarDibujo(lista, id, poligono, medidasDe(poligono))
      : lista.map((s) => (s.id === id ? aModoManual(s) : s)));
  };

  const alBorrar = (id) => {
    onChange(sectoresRef.current.map((s) => (s.id === id ? aModoManual(s) : s)));
    setModo(null);
  };

  const alMover = (c) => {
    setCentro(c);
    // Se guarda como ubicación del proyecto solo si cae en Argentina (no un paneo perdido)
    const enArgentina = c.lat >= -56 && c.lat <= -21 && c.lng >= -74 && c.lng <= -53;
    if (onUbicacionChange && enArgentina && (c.lat !== Number(ubicacion?.lat) || c.lng !== Number(ubicacion?.lng))) onUbicacionChange(c);
  };

  const buscar = async (e) => {
    e.preventDefault();
    const texto = busqueda.trim();
    if (!texto || buscando || bloqueado) return;
    setBuscando(true);
    setBloqueado(true);
    setMensaje(null);
    setTimeout(() => setBloqueado(false), ESPERA_BOTON_BUSCAR_MS);
    try {
      const resultados = await buscarDireccion(texto);
      setOpciones(resultados.length > 1 ? resultados : []);
      if (resultados.length === 0) {
        setMensaje({ tipo: 'error', texto: 'No encontramos esa dirección. Probá con calle y altura (ej.: "Caseros 1191, Córdoba"), tocá "Usar mi ubicación" si estás en la obra, o mové el mapa a mano.' });
      } else {
        irA(resultados[0]);
      }
    } catch (error) {
      setMensaje({ tipo: 'error', texto: error.message });
    } finally {
      setBuscando(false);
    }
  };

  const irA = (r) => {
    mapaRef.current?.setView([r.lat, r.lng], ZOOM_INICIAL);
    setMensaje({ tipo: 'ok', texto: `Centrado en ${r.nombre}. La altura es aproximada: si no es el techo, mové el mapa a mano.` });
  };

  // Ubicación del celular (GPS): lo más preciso cuando Martín está en la obra
  const usarMiUbicacion = () => {
    if (!navigator.geolocation) {
      setMensaje({ tipo: 'error', texto: 'Este navegador no da la ubicación. Buscá la dirección o mové el mapa a mano.' });
      return;
    }
    setUbicando(true);
    setMensaje(null);
    setOpciones([]);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setUbicando(false);
        mapaRef.current?.setView([coords.latitude, coords.longitude], ZOOM_INICIAL);
        const metros = Math.round(coords.accuracy || 0);
        setMensaje({ tipo: 'ok', texto: `Centrado en tu ubicación${metros ? ` (precisión de unos ${metros} m)` : ''}. Si no es el techo, mové el mapa a mano.` });
      },
      (error) => {
        setUbicando(false);
        setMensaje({ tipo: 'error', texto: error.code === 1
          ? 'No diste permiso de ubicación. Activalo para esta página en el navegador (candado al lado de la dirección) o buscá la dirección.'
          : 'No se pudo obtener la ubicación. Probá afuera o con el GPS prendido, o buscá la dirección.' });
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  };

  const fueraDeFoto = capa.id === 'idecor' && !dentroGranCordoba(centro.lat, centro.lng);
  const sinTeselas = teselas.errores >= 4 && teselas.cargadas === 0;

  return (
    <div className="space-y-3" data-mapa-sectores>
      <form onSubmit={buscar} className="space-y-1" role="search">
        <label htmlFor="buscar-direccion" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
          Buscar dirección
        </label>
        <div className="flex gap-2">
          <input
            id="buscar-direccion"
            type="search"
            enterKeyHint="search"
            autoComplete="street-address"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Calle y número, ciudad"
            className="min-w-0 flex-1 min-h-11 px-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
          />
          <Button type="submit" className="min-h-11" loading={buscando} disabled={!busqueda.trim() || bloqueado}>
            Buscar
          </Button>
        </div>
        <Button type="button" variant="secondary" className="min-h-11 w-full sm:w-auto" loading={ubicando} onClick={usarMiUbicacion}>
          Usar mi ubicación (estoy en la obra)
        </Button>
        {opciones.length > 1 && (
          <div className="space-y-1" aria-label="Otras coincidencias">
            <p className="text-xs text-slate-500 dark:text-slate-400">¿No es esa? Elegí la localidad:</p>
            <div className="flex flex-wrap gap-2">
              {opciones.map((r) => (
                <button key={r.nombre} type="button" onClick={() => irA(r)}
                  className="min-h-9 px-3 rounded-full border border-slate-300 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200">
                  {r.nombre}
                </button>
              ))}
            </div>
          </div>
        )}
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Búsqueda: Georef, datos.gob.ar (altura aproximada sobre la cuadra).
        </p>
        {mensaje && (
          <p role={mensaje.tipo === 'error' ? 'alert' : 'status'}
            className={`rounded-xl px-3 py-2 text-sm ${mensaje.tipo === 'error'
              ? 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300'
              : 'bg-emerald-50 text-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-300'}`}>
            {mensaje.texto}
          </p>
        )}
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-xl bg-slate-100 dark:bg-slate-700 p-1" role="group" aria-label="Capa del mapa">
          {capas.map((c) => (
            <button key={c.id} type="button" className={claseBotonCapa(c.id === capa.id)}
              aria-pressed={c.id === capa.id} onClick={() => setCapaId(c.id)}>
              {c.nombre}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 min-h-11 px-1 text-sm font-medium text-slate-700 dark:text-slate-300">
          <input type="checkbox" className="w-5 h-5" checked={verParcelas} onChange={(e) => setVerParcelas(e.target.checked)} />
          Parcelas
        </label>
      </div>

      <div className="relative">
        <MapContainer
          center={[centroInicial.lat, centroInicial.lng]}
          zoom={ZOOM_INICIAL}
          maxZoom={ZOOM_MAXIMO}
          scrollWheelZoom={false}
          className="h-[22rem] sm:h-[28rem] w-full"
        >
          <TileLayer
            key={capa.id}
            url={capa.url}
            attribution={capa.atribucion}
            maxNativeZoom={capa.maxNativeZoom}
            maxZoom={ZOOM_MAXIMO}
            crossOrigin="anonymous"
            eventHandlers={{
              tileload: () => setTeselas((t) => (t.cargadas > 0 ? t : { ...t, cargadas: 1 })),
              tileerror: () => setTeselas((t) => (t.errores >= 4 ? t : { ...t, errores: t.errores + 1 })),
            }}
          />
          {verParcelas && (
            <WMSTileLayer
              url={CAPA_PARCELAS.url}
              params={{ layers: CAPA_PARCELAS.layers, format: 'image/png', transparent: true }}
              opacity={CAPA_PARCELAS.opacidad}
              minZoom={CAPA_PARCELAS.minZoom}
              maxZoom={ZOOM_MAXIMO}
              attribution={CAPA_PARCELAS.atribucion}
              crossOrigin="anonymous"
            />
          )}
          <CapaSectores sectores={sectores} onEditar={alEditar} onBorrar={alBorrar} />
          <ControlDibujo modo={modo} setModo={setModo} onCrear={alCrear} controlRef={controlRef} />
          <SeguirCentro onMover={alMover} />
          <GuardarMapa mapaRef={mapaRef} />
        </MapContainer>
        {(sinTeselas || fueraDeFoto) && (
          <p role="status" className="absolute left-2 right-2 top-2 z-[1000] rounded-xl bg-amber-50/95 px-3 py-2 text-sm text-amber-900 shadow">
            {sinTeselas
              ? 'No se pudo cargar esta capa (¿sin conexión?). Probá otra capa o seguí con largo × ancho en cada sector.'
              : 'Acá no hay foto 2021 de IDECOR (cubre el Gran Córdoba). Usá la capa "Calles".'}
          </p>
        )}
      </div>

      {modo === 'dibujar' ? (
        <div className="space-y-2 rounded-xl bg-amber-50 dark:bg-amber-900/20 p-3">
          <p className="text-sm text-amber-900 dark:text-amber-200">
            Tocá cada esquina del techo. Para cerrar, tocá el primer punto o apretá “Cerrar figura”.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button size="lg" className="min-h-11" onClick={() => controlRef.current?.cerrarFigura()}>Cerrar figura</Button>
            <Button size="lg" variant="secondary" className="min-h-11" onClick={() => setModo(null)}>Cancelar</Button>
          </div>
        </div>
      ) : modo ? (
        <div className="space-y-2 rounded-xl bg-amber-50 dark:bg-amber-900/20 p-3">
          <p className="text-sm text-amber-900 dark:text-amber-200">
            {modo === 'editar'
              ? 'Arrastrá los vértices para ajustar el contorno. El área se actualiza sola.'
              : 'Tocá el dibujo que querés borrar. El sector queda, en modo manual.'}
          </p>
          <Button size="lg" fullWidth className="min-h-11" onClick={() => setModo(null)}>Listo</Button>
        </div>
      ) : (
        <div className="space-y-2">
          <Button size="xl" fullWidth className="min-h-12" onClick={() => setModo('dibujar')}>Dibujar sector</Button>
          {hayDibujos && (
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" size="lg" className="min-h-11" onClick={() => setModo('editar')}>Editar dibujos</Button>
              <Button variant="secondary" size="lg" className="min-h-11" onClick={() => setModo('borrar')}>Borrar dibujo</Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default MapaSectores;
