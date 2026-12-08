import React, { useEffect, useState } from 'react';
import { EVENTO_NUEVA_VERSION, activarNuevaVersion } from '../services/pwa';

/** Avisos arriba del contenido: sin conexión y versión nueva de la app. */
const AvisosApp = () => {
  const [sinConexion, setSinConexion] = useState(typeof navigator !== 'undefined' && navigator.onLine === false);
  const [nuevaVersion, setNuevaVersion] = useState(false);

  useEffect(() => {
    const offline = () => setSinConexion(true);
    const online = () => setSinConexion(false);
    const nueva = () => setNuevaVersion(true);
    window.addEventListener('offline', offline);
    window.addEventListener('online', online);
    window.addEventListener(EVENTO_NUEVA_VERSION, nueva);
    return () => {
      window.removeEventListener('offline', offline);
      window.removeEventListener('online', online);
      window.removeEventListener(EVENTO_NUEVA_VERSION, nueva);
    };
  }, []);

  if (!sinConexion && !nuevaVersion) return null;

  return (
    <div className="px-4 pt-4 lg:px-8 space-y-2 print:hidden">
      {sinConexion && (
        <div role="status" className="rounded-xl bg-slate-900 px-4 py-3 text-sm text-white">
          <strong>Sin conexión.</strong> Podés seguir cargando y guardando presupuestos. El mapa muestra solo lo que ya se vio y
          el buscador de direcciones no anda: usá el modo manual.
        </div>
      )}
      {nuevaVersion && (
        <div role="status" className="flex items-center justify-between gap-3 rounded-xl bg-primary-700 px-4 py-3 text-sm text-white">
          <span>Hay una versión nueva de la app. Guardá lo que estés cargando y actualizá.</span>
          <button
            type="button"
            onClick={activarNuevaVersion}
            className="shrink-0 rounded-lg bg-white px-3 py-1.5 font-semibold text-primary-700 hover:bg-primary-50"
          >
            Actualizar
          </button>
        </div>
      )}
    </div>
  );
};

export default AvisosApp;
