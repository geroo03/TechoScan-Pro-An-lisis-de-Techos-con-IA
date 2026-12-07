# 03. Especificación del medidor por sectores

Basado en el estudio de factibilidad del 3/12/2026: https://claude.ai/artifact/TBdvrkgqCRThDE9Qvw8DQW

## Objetivo

Martín busca la dirección, ve la foto satelital con el límite de la parcela, dibuja uno o más
**sectores** del techo, carga en la obra la inclinación y el alto de babeta de cada uno, y obtiene
los m² a presupuestar con un margen a favor (20% por defecto). Los sectores marcados son los que
entran en el trabajo y salen en el croquis del presupuesto y del contrato.

## Decisiones ya tomadas (no cambiar sin consultar)

- **Web app / PWA**, no app nativa. Se reusa Leaflet, que ya está en el proyecto.
- **No** medir con cámara/AR (ARCore funciona mejor entre 0,5 y 5 m y falla en superficies lisas como membrana) ni con GPS caminando el borde (el error del GPS del celular es de varios metros, del tamaño del techo).
- El catastro **no** da los m² de techo: la superficie cubierta suma todas las plantas. Solo se usa para mostrar el límite de la parcela.

## Fuentes de datos (verificá documentación y términos vigentes antes de usar)

| Qué | Fuente | Notas |
| --- | --- | --- |
| Parcelas | IDECOR (Infraestructura de Datos Espaciales de Córdoba). WMS de ejemplo: `https://idecor-ws.mapascordoba.gob.ar/geoserver/idecor/parcelas/wms`, capa `parcelas`. Lista de geoservicios: https://www.mapascordoba.gob.ar/#/geoservicios | Licencia CC BY-SA 4.0: mostrar "Fuente: IDECOR". La URL es de una nota de 2020: confirmala en Mapas Córdoba. Info: https://www.idecor.gob.ar/web-service-y-apis/ y https://www.idecor.gob.ar/terminos-y-condiciones/ |
| Foto satelital | Un proveedor de teselas satelitales con licencia que permita este uso (Esri, Mapbox, Google Map Tiles u otro) | Elegí uno, explicá por qué, revisá sus términos y atribución. Que el proveedor sea configurable. Clave en `VITE_*`, restringida por dominio. |
| Buscar dirección | Un geocodificador con cobertura en Córdoba (por ejemplo, la API Georef del Estado argentino, Nominatim o Google Geocoding) | Revisá límites de uso. Nominatim público tiene política de uso estricta. |
| Dibujo de polígonos | Un plugin de dibujo para Leaflet que se mantenga activo | Verificá mantenimiento y compatibilidad con react-leaflet 4. |
| Área | Cálculo geodésico (por ejemplo `@turf/area`) | Nunca largo × ancho sobre coordenadas en grados. |

Si el proveedor satelital tiene costo, en el volumen de AquaTech (decenas a cientos de presupuestos por mes) debería quedar dentro de los cupos gratis. Verificalo y documentalo.

## Modelo de datos (sugerido)

```ts
type Sector = {
  id: string;
  nombre: string;              // "Sector 1 - Losa principal"
  incluido: boolean;           // entra en el trabajo
  poligono: GeoJSON.Polygon | null;   // null en modo manual
  areaPlantaM2: number;        // del dibujo, o largo × ancho en modo manual
  inclinacionGrados: number;   // 0 a 60, default 2 (losa)
  perimetroConParapetoM: number;     // tramos con parapeto (editable; por defecto el perímetro del polígono)
  altoBabetaM: number;         // default configurable 0.30
  medidaControl?: { esperadaM: number; medidaM: number };  // un lado medido con cinta/láser
  sistemaId?: string;          // sistema de impermeabilización elegido
  fotos?: string[];
};
```

## Fórmulas (funciones puras en `src/services/medicion.js` con tests)

```
areaReal     = areaPlanta / cos(inclinación)
areaBabeta   = perimetroConParapeto × altoBabeta
m2Sector     = (areaReal + areaBabeta) × (1 + margen)
m2Total      = suma de m2Sector de los sectores con incluido = true
```

- `margen` configurable en Configuración, default 0,20. Se muestra siempre en el resultado ("incluye 20% a favor").
- Redondear hacia arriba a 0,5 m² solo al mostrar. Internamente, sin redondeo.
- Validar: inclinación entre 0 y 60°, alto de babeta entre 0 y 1,5 m, área > 0. Mensajes claros si no.
- **Medida de control**: si |medida − esperada| / esperada > 5%, mostrar aviso: "El dibujo difiere X% de lo medido. Revisá el contorno o usá modo manual."
- Aviso si la inclinación es mayor a 30°: "En techos inclinados verificá la pendiente en obra: un error de 5° cambia mucho los m²."

Valores de control para los tests (calculados):

| Inclinación | Extra sobre planta |
| --- | --- |
| 2° | 0,1% |
| 10° | 1,5% |
| 20° | 6,4% |
| 30° | 15,5% |
| 35° | 22,1% |
| 45° | 41,4% |

Ejemplo completo: techo plano 10 × 10 m (100 m²), 2°, parapeto en los 4 lados (40 m), babeta 0,30 m, margen 20%
→ areaReal 100,06; babeta 12; (112,06) × 1,2 = **134,47 m²**.

## Pantalla

1. Buscador de dirección → centra el mapa (zoom alto) con capa satelital + parcelas IDECOR semitransparentes.
2. Botón "Nuevo sector" → dibuja polígono → pide nombre. Lista de sectores al costado (abajo en celular), cada uno con color y número visibles en el mapa.
3. Por sector: inclinación, perímetro con parapeto (precargado con el perímetro del polígono), alto de babeta, medida de control, incluido sí/no, sistema.
4. Resumen: tabla por sector (m² planta, m² reales, babeta, m² con margen) y total.
5. **Modo manual**: el mismo sector pero con largo × ancho cargados a mano (sin señal, techo tapado por árboles).
6. Guardar la vista del mapa con los sectores como imagen para el PDF (ver `04-presupuesto-y-contrato.md`). Ojo con CORS de las teselas al capturar.

Usable con una mano en un celular de gama media, al sol: botones grandes, buen contraste.

## Criterios de aceptación

- [ ] Con el ejemplo de 10 × 10 m de arriba, la app muestra 134,5 m².
- [ ] Los tests de la tabla de inclinaciones pasan.
- [ ] Un polígono dibujado sobre un rectángulo conocido da un área dentro del ±1% del cálculo geodésico de referencia.
- [ ] Sin señal, el modo manual permite terminar el presupuesto.
- [ ] La atribución "Fuente: IDECOR" y la del proveedor satelital se ven en el mapa y en el PDF.
- [ ] Ninguna clave de API está en el código ni en el repo.
