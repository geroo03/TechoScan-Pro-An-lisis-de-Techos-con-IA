// leaflet-geoman espera encontrar Leaflet en `window.L` (no lo importa). Este módulo se importa
// antes que geoman para que use la misma instancia de Leaflet que react-leaflet.
import L from 'leaflet';

if (typeof window !== 'undefined') window.L = L;

export default L;
