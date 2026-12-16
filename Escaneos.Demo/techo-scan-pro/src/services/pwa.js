// App instalable (Etapa 4): registro del service worker y aviso de versión nueva.
// El service worker lo genera pwa/plugin.js en el build; en desarrollo no se registra.

/** Evento que avisa a la interfaz que hay una versión nueva esperando. */
export const EVENTO_NUEVA_VERSION = 'aquatech:nueva-version';

let registro = null;
let actualizacionPedida = false;
let recargando = false;

const avisar = () => window.dispatchEvent(new CustomEvent(EVENTO_NUEVA_VERSION));

export const registrarServiceWorker = async () => {
  if (!('serviceWorker' in navigator)) return;
  try {
    // Relativo a la app: en la web de AquaTech vive en /medidor/ y no tiene que tocar el resto del sitio
    const base = import.meta.env.BASE_URL;
    registro = await navigator.serviceWorker.register(`${base}sw.js`, { scope: base });
  } catch (error) {
    console.error('No se pudo registrar el service worker:', error);
    return;
  }
  // Ya había una versión esperando (se abrió la app con otra pestaña vieja)
  if (registro.waiting && navigator.serviceWorker.controller) avisar();
  registro.addEventListener('updatefound', () => {
    const nuevo = registro.installing;
    nuevo?.addEventListener('statechange', () => {
      // "installed" con un controlador activo = es una actualización, no la primera instalación
      if (nuevo.state === 'installed' && navigator.serviceWorker.controller) avisar();
    });
  });
  // Al volver a la app, se fija si hay versión nueva
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') registro.update().catch(() => {});
  });
  // Cuando la versión nueva toma el control, se recarga una sola vez. Solo si el usuario tocó
  // "Actualizar": en la primera instalación el service worker también toma el control y ahí no
  // hay que recargar (se perdería lo que se está cargando).
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!actualizacionPedida || recargando) return;
    recargando = true;
    window.location.reload();
  });
};

/** Activa la versión que está esperando (la página se recarga sola). */
export const activarNuevaVersion = () => {
  if (!registro?.waiting) return;
  actualizacionPedida = true;
  registro.waiting.postMessage({ tipo: 'ACTIVAR' });
};

/**
 * Pide que el navegador no borre los datos guardados (localStorage) cuando le falta espacio.
 * En Android se concede casi siempre si la app está instalada. Devuelve true/false o null si no hay API.
 */
export const pedirAlmacenamientoPersistente = async () => {
  try {
    if (!navigator.storage?.persist) return null;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return null;
  }
};
