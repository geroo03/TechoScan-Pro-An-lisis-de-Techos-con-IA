// Capas del mapa de sectores. Sin Leaflet: solo URLs, atribuciones y la elección de capa.

const IDECOR_WMTS = 'https://idecor-tiles.mapascordoba.gob.ar/geoserver/gwc/service/wmts'
  + '?layer=idecor-tiles:Mosaico_CBAFeb2021&style=&tilematrixset=EPSG:900913&Service=WMTS&Request=GetTile'
  + '&Version=1.0.0&Format=image/jpeg&TileMatrix=EPSG:900913:{z}&TileCol={x}&TileRow={y}';

/** Zoom máximo del mapa (las teselas se estiran más allá de su zoom nativo). */
export const ZOOM_MAXIMO = 21;

/** Gran Córdoba, donde hay ortofoto IDECOR 2021 (aproximado). */
export const BBOX_GRAN_CORDOBA = { oeste: -64.36, este: -64.02, sur: -31.55, norte: -31.23 };

export const dentroGranCordoba = (lat, lng) =>
  Number.isFinite(lat) && Number.isFinite(lng)
  && lat >= BBOX_GRAN_CORDOBA.sur && lat <= BBOX_GRAN_CORDOBA.norte
  && lng >= BBOX_GRAN_CORDOBA.oeste && lng <= BBOX_GRAN_CORDOBA.este;

/**
 * Capas base. `esri` solo existe si hay clave (VITE_ESRI_API_KEY, restringida por dominio):
 * sin clave no se muestra.
 */
export const capasBase = (claveEsri) => {
  const capas = [
    {
      id: 'idecor',
      nombre: 'Foto 2021',
      url: IDECOR_WMTS,
      maxNativeZoom: 20,
      atribucion: 'Ortofoto 2021: <a href="https://www.idecor.gob.ar/" target="_blank" rel="noopener">IDECOR</a> – Gobierno de Córdoba (CC BY-SA 4.0)',
    },
    {
      id: 'osm',
      nombre: 'Calles',
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      maxNativeZoom: 19,
      atribucion: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">colaboradores de OpenStreetMap</a>',
    },
  ];
  if (claveEsri) {
    capas.push({
      id: 'esri',
      nombre: 'Satélite',
      url: `https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token=${encodeURIComponent(claveEsri)}`,
      maxNativeZoom: 19,
      atribucion: 'Powered by Esri | Source: Esri, Vantor, Earthstar Geographics, and the GIS User Community',
    });
  }
  return capas;
};

/** Parcelas IDECOR (WMS), semitransparentes encima de la foto. */
export const CAPA_PARCELAS = {
  url: 'https://idecor-ws.mapascordoba.gob.ar/geoserver/idecor/parcelas/wms',
  layers: 'parcelas',
  minZoom: 15,
  opacidad: 0.6,
  atribucion: 'Parcelas: <a href="https://www.idecor.gob.ar/" target="_blank" rel="noopener">IDECOR</a> – Gobierno de Córdoba (CC BY-SA 4.0)',
};

/**
 * Capa con la que arranca el mapa: en el Gran Córdoba la ortofoto IDECOR; afuera, la satelital de
 * Esri si hay clave, y si no, las calles de OpenStreetMap.
 */
export const capaSegunUbicacion = (lat, lng, hayEsri) => {
  if (dentroGranCordoba(lat, lng)) return 'idecor';
  return hayEsri ? 'esri' : 'osm';
};
