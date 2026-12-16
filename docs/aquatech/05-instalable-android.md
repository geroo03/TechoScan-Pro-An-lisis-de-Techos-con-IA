# 05. App instalable en Android (Etapa 4)

## Qué quedó hecho

La app es una **PWA**: se instala desde Chrome en el celular y abre a pantalla completa, con el ícono de la "A" de AquaTech.

- **Manifest** (`public/manifest.webmanifest`): nombre "AquaTech · Medidor y presupuestos", ícono 192 y 512, ícono *maskable* (con margen para la máscara redonda de Android), colores blancos y accesos directos a "Nuevo presupuesto" y "Proyectos".
- **Íconos** (`public/icons/`): la "A" recortada de `logo-negro.png`. Reemplazan al favicon de la demo vieja de TechoScan.
- **Service worker** (`pwa/sw.template.js`, lo arma `pwa/plugin.js` en cada `npm run build`, sin dependencias nuevas):
  - Instala la app completa (~1,7 MB), incluidos el mapa y el generador de PDF, que se cargan aparte.
  - **Sin señal** abre, carga presupuestos (medición en modo manual), los guarda, genera el PDF y lista los proyectos.
  - Guarda las fotos aéreas y parcelas de **IDECOR ya vistas** (hasta 800 teselas): si Martín busca la dirección en la casa, en la obra el mapa de esa zona anda sin señal.
  - Nominatim, OpenStreetMap y Esri no se guardan: van directo a la red.
  - **Versión nueva**: aparece un aviso con "Actualizar". No se recarga sola, para no perder lo que se está cargando.
- **Aviso "Sin conexión"** arriba del contenido.
- **Borrador del presupuesto en carga**: si Android cierra la app en medio (al abrir la cámara o pasar a WhatsApp), al volver se recupera lo cargado, con opción de empezar de cero.
- **Almacenamiento persistente**: la app le pide al navegador que no borre sus datos cuando falta espacio (`navigator.storage.persist()`).
- **Netlify** (`public/_headers`): `sw.js` y el manifest sin caché; los archivos con hash, caché de un año.

## Cómo instalarla en el celular

1. Abrir la dirección de la app en **Chrome** (tiene que ser HTTPS; Netlify lo da).
2. Chrome muestra "Instalar app" o, si no, menú ⋮ → **Agregar a pantalla principal** → Instalar.
3. Abrirla una vez con señal: ahí queda instalada para usar sin conexión.

Los datos viven en el celular (en el almacenamiento de Chrome para esa dirección). Hacer **respaldos** desde Configuración.

## ¿Conviene publicarla en Play Store con Bubblewrap?

**Recomendación: no por ahora.** Instalada desde Chrome, en Android ya es una app (WebAPK): ícono propio, pantalla completa, aparece en la lista de apps y se actualiza sola. Para una herramienta que usa Martín solo, Play Store suma trámites sin sumar funciones.

Conviene si después se quiere ofrecer la app a otros (otros aplicadores, clientes del Plan) y que la encuentren en la tienda.

Qué haría falta:

- **Cuenta de desarrollador de Google Play** (pago único). Las cuentas personales creadas después del 13/11/2023 tienen que hacer una **prueba cerrada con al menos 12 testers durante 14 días seguidos** antes de pedir acceso a producción; las cuentas de organización están exentas ([Google Play](https://support.google.com/googleplay/android-developer/answer/14151465)).
- **Bubblewrap** (`npm i -g @bubblewrap/cli`, de GoogleChromeLabs): `bubblewrap init --manifest https://<dominio>/manifest.webmanifest` y `bubblewrap build` arman el `.aab` firmado ([guía de Chrome](https://developer.chrome.com/docs/android/trusted-web-activity/quick-start)).
- **Clave de firma** guardada con su respaldo (si se pierde, no se puede actualizar la app).
- **Digital Asset Links**: publicar `/.well-known/assetlinks.json` con la huella de la clave de firma y la de subida de Play (`bubblewrap fingerprint generateAssetLinks`). Sin eso, la app abre con la barra de Chrome arriba.
- **Dominio fijo**: la app de Play queda atada a la dirección. Conviene un dominio propio (ej.: `medidor.aquatechsolutions.com.ar`) antes que la de Netlify.
- Ficha de la tienda: política de privacidad, formulario de seguridad de datos, capturas.
- Ojo con los datos: la app de Play usa el almacenamiento de Chrome de ese dominio. Si se cambia de dirección, los proyectos no pasan solos: exportar e importar el respaldo.
