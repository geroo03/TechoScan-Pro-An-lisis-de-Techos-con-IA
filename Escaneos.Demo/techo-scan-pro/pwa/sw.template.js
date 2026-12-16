/* Service worker de AquaTech · Medidor (Etapa 4). Lo arma pwa/plugin.js en cada build:
   reemplaza las marcas de VERSION y PRECACHE por la versión y la lista de archivos del build. */
const VERSION = '__VERSION__';
const PRECACHE = __PRECACHE__;

const CACHE_APP = `app-${VERSION}`;
const CACHE_TESELAS = 'teselas-idecor-v1';
const CACHE_FUENTES = 'fuentes-v1';
const MAX_TESELAS = 800; // ~15-25 MB de fotos aéreas ya vistas
const HOSTS_IDECOR = ['idecor-tiles.mapascordoba.gob.ar', 'idecor-ws.mapascordoba.gob.ar'];
const HOSTS_FUENTES = ['fonts.googleapis.com', 'fonts.gstatic.com'];

// Instala la app completa (incluidos el mapa y el PDF, que se cargan aparte). No se activa sola:
// espera a que el usuario toque "Actualizar", así no se recarga en medio de un presupuesto.
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_APP).then((cache) => cache.addAll(PRECACHE)));
});

self.addEventListener('message', (event) => {
  if (event.data?.tipo === 'ACTIVAR') self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const nombres = await caches.keys();
    await Promise.all(nombres.filter((n) => n.startsWith('app-') && n !== CACHE_APP).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

const recortar = async (nombre, maximo) => {
  const cache = await caches.open(nombre);
  const claves = await cache.keys();
  for (let i = 0; i < claves.length - maximo; i += 1) await cache.delete(claves[i]);
};

// Responde con lo guardado y actualiza en segundo plano. Solo guarda respuestas legibles (no opacas).
const guardadoYActualizar = async (event, nombre, maximo) => {
  const cache = await caches.open(nombre);
  const guardada = await cache.match(event.request);
  const red = fetch(event.request)
    .then(async (resp) => {
      if (resp.ok && resp.type !== 'opaque') {
        await cache.put(event.request, resp.clone());
        if (maximo) await recortar(nombre, maximo);
      }
      return resp;
    })
    .catch(() => null);
  if (guardada) {
    event.waitUntil(red);
    return guardada;
  }
  return (await red) || Response.error();
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Páginas de la app: siempre la app instalada (anda sin señal; las rutas las resuelve React)
  if (request.mode === 'navigate' && url.origin === self.location.origin) {
    event.respondWith((async () => (await caches.match(new URL('./index.html', self.location).href, { ignoreVary: true })) || fetch(request))());
    return;
  }
  // Archivos de la app: primero lo instalado. ignoreVary: el servidor responde "Vary: Origin" y los
  // scripts de módulo se piden con Origin; sin esto la copia instalada no coincide y sin señal falla.
  if (url.origin === self.location.origin) {
    if (url.pathname === self.location.pathname) return;
    // Fuera de la carpeta de la app (ej.: el panel de presupuestos de la web): directo a la red
    if (!url.href.startsWith(self.registration.scope)) return;
    event.respondWith((async () => (await caches.match(request, { ignoreVary: true })) || fetch(request))());
    return;
  }
  // Fotos aéreas y parcelas de IDECOR ya vistas: sirven en la obra sin señal
  if (HOSTS_IDECOR.includes(url.hostname)) {
    event.respondWith(guardadoYActualizar(event, CACHE_TESELAS, MAX_TESELAS));
    return;
  }
  if (HOSTS_FUENTES.includes(url.hostname)) {
    event.respondWith(guardadoYActualizar(event, CACHE_FUENTES, 30));
  }
  // El resto (buscador Georef, OpenStreetMap, Esri) va directo a la red
});
