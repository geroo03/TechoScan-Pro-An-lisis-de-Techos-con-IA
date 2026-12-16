# Medidor y presupuestos de AquaTech

Herramienta interna de AquaTech Solutions (impermeabilizaciones, Córdoba) para cargar los datos de un techo, elegir el sistema y armar el presupuesto de mano de obra. La usa Martín desde el celular. Los datos del negocio salen de `docs/aquatech/01-contexto-negocio.md` (en la raíz del repo) y lo que falta confirmar está en `docs/aquatech/PENDIENTES.md`.

Etapa actual: **1, limpieza y seguridad**. El medidor por sectores con mapa (etapa 2), el PDF con el formato del presupuesto en papel y el croquis (etapa 3) y la instalación en Android (etapa 4) vienen después.

## Cómo correrla

Necesita Node 20.19 o más nuevo (probada con Node 24).

```bash
cd Escaneos.Demo/techo-scan-pro
npm ci          # instala las dependencias exactas del package-lock
npm run dev     # http://localhost:5173
npm test        # tests de las funciones de cálculo, CSV, configuración y respaldo (Vitest)
npm run build   # build de producción en dist/
npm run preview # sirve dist/ para revisarla
```

Publicada dentro de la web de AquaTech: **https://aquatechsolutions.com.ar/medidor/**. La compila el workflow de `geroo03/AquaTechSolutions` (`deploy.yml`: en cada push ahí y todos los días a las 00:05) con `BASE_PATH=/medidor/` y la copia a `dist/medidor/`. Un cambio acá llega a la web en la próxima corrida (o corriendo ese workflow a mano). Este repo solo prueba (`.github/workflows/pruebas.yml`). Las rutas van con `#` (`/medidor/#/proyectos/3`, `HashRouter`) porque GitHub Pages no tiene reescrituras, y el service worker queda limitado a `/medidor/` para no tocar el resto del sitio. `netlify.toml` y `public/_headers` quedan por si algún día se publica aparte.

## Variables de entorno

Todas opcionales: sin ninguna, la app funciona completa. Se cargan en un `.env` (copiá `.env.example`); `.env` está en `.gitignore`.

| Variable | Para qué |
| --- | --- |
| `VITE_ESRI_API_KEY` | Opcional. Suma la capa "Satélite" (Esri World Imagery) al mapa del paso Medición, útil fuera del Gran Córdoba. Sin clave, esa capa no aparece. |

**Una clave que usa el navegador queda a la vista de cualquiera:** tiene que estar restringida por dominio (referrer) en el panel del proveedor; para Esri, en ArcGIS Location Platform.

## Pantallas

| Pantalla | Qué hace |
| --- | --- |
| Inicio | Presupuestos por estado (borrador, enviado, aceptado, rechazado), aceptados del mes y acceso rápido a uno nuevo. |
| Nuevo presupuesto | Asistente en 6 pasos: foto (opcional), datos del cliente y del techo, medición, sistema, cálculo y resumen. Si un sistema elegido no tiene precio, lo avisa y no deja avanzar. |
| Paso Medición | Buscador de dirección (Georef de datos.gob.ar, interpola la altura; "Usar mi ubicación" con el GPS del celular) y mapa con la ortofoto 2021 de IDECOR y las parcelas encima ("Calles" de OpenStreetMap para fuera del Gran Córdoba). "Dibujar sector" marca el contorno del techo tocando las esquinas: área y perímetro geodésicos (turf), nunca largo × ancho en grados. El perímetro precarga el largo con parapeto hasta que se edite a mano. Cada sector se ve con su número y color, igual que en la lista; los vértices se editan y el dibujo se borra sin perder el sector. Sin conexión (o si el mapa no carga) se avisa y se sigue en **modo manual**: largo × ancho por sector. Abajo, la tabla por sector y el total con margen. |
| Proyectos | Lista con búsqueda y filtro por estado. |
| Detalle | Presupuesto con N° correlativo y estado con fecha. Se cargan Cliente del Plan (con vivienda), plazo, forma de pago, inicio y materiales (se guardan solos). **Descargar PDF**: hoja 1 con el formato del modelo en papel y hoja 2 con el croquis del área a tratar (ortofoto, sectores numerados, incluidos con relleno y excluidos rayados, escala y norte). **Croquis (anexo)**: solo la hoja 2, para el contrato. **Enviar por WhatsApp**: en el celular comparte el PDF con la hoja de compartir; en la compu lo descarga y abre el chat del cliente (wa.me). Al enviarlo, un borrador pasa a enviado. **Pasar al panel**: abre el panel de presupuestos de AquaTech (aquatechsolutions.com.ar/presupuestos/) con un presupuesto nuevo cargado: cliente, una línea de mano de obra por sector con sus m² y precio, materiales, garantía y notas (plan, plazo, forma de pago). Funciona aunque falten precios: se completan en el panel. Los datos viajan en el link, después del `#`, y no pasan por ningún servidor (`services/panelAquaTech.js`). Si falta un precio o un dato, el PDF no se genera y la pantalla dice qué falta. |
| Configuración | Datos de la empresa, condición fiscal e IVA (vacíos hasta que los defina el contador), precio por m² de cada sistema, margen y babeta del medidor, validez del presupuesto, tolerancia de medición y forma de pago habitual, respaldo en JSON y planilla CSV. |

## Cómo calcula

Una fila de mano de obra por sector incluido y sistema: m² del sector con margen (redondeados hacia arriba a 0,5) × precio por m² del sistema. El total de m² es la suma de esos valores redondeados, así la pantalla y el PDF coinciden. Cliente del Plan: 50% de descuento sobre la mano de obra (no sobre materiales; la capa aisladora queda afuera hasta que Martín confirme). Los materiales se cargan a mano en el detalle. Sin factores de dificultad ni margen: el precio por m² es el de Martín. Los materiales no se calculan solos (no hay rendimientos confirmados). El IVA se suma solo si hay un porcentaje cargado en Configuración. Los precios iniciales son los publicados el 27/11/2026 para techos vírgenes; se editan en Configuración. Ver `src/services/presupuestoPapel.js`.

## App instalable (PWA)

Se instala desde Chrome en Android (menú ⋮ → Agregar a pantalla principal) y funciona sin señal: carga, medición manual, guardado, PDF y lista de proyectos. Guarda las fotos aéreas de IDECOR ya vistas. Cuando hay una versión nueva avisa con un botón "Actualizar" (no se recarga sola). Si Android cierra la app a mitad de un presupuesto, al volver se recupera lo cargado.

El service worker se genera solo en el build (`pwa/plugin.js` + `pwa/sw.template.js`): en `npm run dev` no se registra. Para probarlo: `npm run build && npx vite preview`. Detalle y recomendación sobre Play Store: `docs/aquatech/05-instalable-android.md`.

## Dónde se guardan los datos

En el `localStorage` del navegador: si se borran los datos del navegador, se pierde todo. Por eso en Configuración está **Descargar respaldo** (un JSON con proyectos y configuración) e **Importar respaldo**. Las fotos se achican a 1600 px antes de guardarlas. Si el almacenamiento se llena, la app avisa y no da el proyecto por guardado.

## Estructura

```
src/
  services/        lógica sin React, con tests en __tests__/
    calculations.js  sistemas, garantías, precios y cálculo del presupuesto
    storage.js       localStorage, configuración por defecto, respaldo y CSV
    csv.js           CSV seguro (escapa comillas y fórmulas)
    imagenes.js      compresión de fotos
    medicion.js      fórmulas del medidor por sectores
    geo.js           polígonos Leaflet ↔ GeoJSON, área y perímetro geodésicos
    sectoresDibujo.js  un dibujo del mapa → sector (y vuelta a modo manual)
    capasMapa.js     capas del mapa (IDECOR, OpenStreetMap, Esri con clave) y atribuciones
    geocodificador.js  buscador de direcciones (Georef: calle con altura, filtra localidad, caché)
    presupuestoPapel.js  presupuesto con el formato en papel: filas, descuento del plan, materiales, faltantes
    pdfPresupuesto.js  PDF (hoja 1 presupuesto, hoja 2 croquis), se carga aparte
    croquis.js       imagen del croquis: encuadre, teselas, sectores con trama, escala y norte
    estados.js       borrador, enviado, aceptado, rechazado (con fecha) y aceptados del mes
    whatsapp.js      teléfono argentino para wa.me, texto del envío y Web Share API
    pwa.js           registro del service worker, aviso de versión nueva, almacenamiento persistente
    borrador.js      borrador del presupuesto en carga (se recupera si se cierra la app)
  context/AppContext.jsx  estado global y avisos
  pages/           Dashboard, NuevoEscaneo, Proyectos, DetalleProyecto, Configuracion
  components/      botones, campos, tarjetas, layout, MedidorSectores y MapaSectores (mapa cargado aparte)
pwa/               plugin de Vite que arma el service worker (sw.template.js)
public/            logos e íconos de AquaTech, manifest, _redirects y _headers (Netlify)
```

React 18, Vite 8, Tailwind 3, React Router 7, Leaflet, leaflet-geoman (dibujo), turf (área y perímetro) y jsPDF 4. El mapa de sectores (geoman + turf) se descarga recién al llegar al paso Medición.
