import React, { Component, Suspense, lazy, useEffect, useMemo, useState } from 'react';
import Card from './Card';
import Button from './Button';
import Input from './Input';
import {
  superficiePresupuestable,
  redondearParaMostrar,
  resumenSector,
  sectorManual,
} from '../services/medicion';
import { formatearSuperficie } from '../services/calculations';
import { aModoManual, colorSector } from '../services/sectoresDibujo';

/**
 * Medidor por sectores. Cada sector: área en planta, inclinación, tramos con parapeto, alto de
 * babeta, medida de control y si entra en el trabajo. Las fórmulas están en services/medicion.js.
 * El área sale del dibujo sobre el mapa (MapaSectores, cargado aparte: sector con `poligono`) o
 * del modo manual (largo × ancho a mano: sin señal o techo tapado).
 */

// El mapa (geoman + turf) se descarga recién al llegar a este paso
const cargarMapa = () => import('./MapaSectores');

/** Si el mapa no carga (sin conexión, chunk que no baja), se avisa y se sigue en modo manual. */
class RespaldoMapa extends Component {
  constructor(props) {
    super(props);
    this.state = { error: false };
  }

  static getDerivedStateFromError() {
    return { error: true };
  }

  render() {
    return this.state.error ? this.props.aviso : this.props.children;
  }
}

const AvisoSinMapa = ({ texto, onReintentar }) => (
  <div role="status" className="space-y-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 px-4 py-3 text-sm text-amber-900 dark:text-amber-200">
    <p>{texto}</p>
    <Button variant="secondary" className="min-h-11" onClick={onReintentar}>Probar de nuevo</Button>
  </div>
);

const SeccionMapa = (props) => {
  const [intento, setIntento] = useState(0);
  const [enLinea, setEnLinea] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false));
  useEffect(() => {
    const actualizar = () => setEnLinea(navigator.onLine !== false);
    window.addEventListener('online', actualizar);
    window.addEventListener('offline', actualizar);
    return () => {
      window.removeEventListener('online', actualizar);
      window.removeEventListener('offline', actualizar);
    };
  }, []);
  // Un lazy nuevo por intento: React guarda el error del import anterior
  const Mapa = useMemo(() => lazy(cargarMapa), [intento]);
  const reintentar = () => {
    setEnLinea(typeof navigator === 'undefined' ? true : navigator.onLine !== false);
    setIntento((n) => n + 1);
  };
  const textoSinMapa = 'No se pudo cargar el mapa (¿sin conexión?). Cargá largo × ancho en cada sector: el presupuesto se puede terminar igual.';

  return (
    <Card title="Dibujar sobre la foto aérea" padding="sm">
      <div>
        {!enLinea ? (
          <AvisoSinMapa texto="Sin conexión: el mapa no está disponible. Cargá largo × ancho en cada sector: el presupuesto se puede terminar igual." onReintentar={reintentar} />
        ) : (
          <RespaldoMapa key={intento} aviso={<AvisoSinMapa texto={textoSinMapa} onReintentar={reintentar} />}>
            <Suspense fallback={<p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">Cargando mapa…</p>}>
              <Mapa {...props} />
            </Suspense>
          </RespaldoMapa>
        )}
      </div>
    </Card>
  );
};

// Número de un campo: vacío o inválido = NaN, para que validarSector lo marque.
const aNumero = (valor) => (valor === '' || valor === null ? NaN : Number(valor));
const valorCampo = (n) => (Number.isFinite(n) ? n : '');
const idNuevo = () => `sector-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export const sectorInicial = (n, altoBabetaM) =>
  sectorManual({ n, largo: 10, ancho: 10, id: idNuevo(), ...(Number.isFinite(altoBabetaM) ? { altoBabetaM } : {}) });

/**
 * m² que van al presupuesto: cada sector incluido con margen y redondeado hacia arriba a 0,5 m², y
 * después la suma. Es la cifra que se muestra y la suma de las filas de mano de obra del PDF.
 */
export const superficieAPresupuestar = (sectores, margen) => superficiePresupuestable(sectores, margen);

/** Si hay que frenar el asistente: algún sector incluido con errores o nada para presupuestar. */
export const sectoresListos = (sectores, margen) => {
  const incluidos = sectores.filter((s) => s.incluido);
  return incluidos.length > 0 && incluidos.every((s) => resumenSector(s, margen).errores.length === 0);
};

const SectorCard = ({ sector, numero, color, margen, onChange, onRemove, puedeBorrar }) => {
  const resumen = resumenSector(sector, margen);
  const set = (patch) => onChange({ ...sector, ...patch });
  const setMedidas = (campo, valor) => {
    const manual = { ...(sector.manual || {}), [campo]: aNumero(valor) };
    const largo = manual.largoM;
    const ancho = manual.anchoM;
    set({
      manual,
      medidasEditadas: true, // el próximo dibujo ya no toma este sector
      areaPlantaM2: largo * ancho,
      // El parapeto sigue al rectángulo mientras no se haya cambiado a mano
      ...(sector.parapetoEditado ? {} : { perimetroConParapetoM: 2 * (largo + ancho) }),
    });
  };

  return (
    <Card padding="md">
      <div className="flex items-start gap-3">
        <span className="mt-1 w-8 h-8 shrink-0 rounded-full text-white flex items-center justify-center text-sm font-bold"
          style={{ backgroundColor: color }}>
          {numero}
        </span>
        <div className="flex-1 min-w-0 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <Input
              label="Nombre del sector"
              value={sector.nombre}
              onChange={(e) => set({ nombre: e.target.value })}
              placeholder="Ej: Losa principal"
              className="flex-1"
            />
            <label className="flex items-center gap-2 min-h-11 text-sm font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={sector.incluido}
                onChange={(e) => set({ incluido: e.target.checked })}
                className="w-5 h-5"
              />
              Entra en el trabajo
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {sector.poligono ? (
              <div className="col-span-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-700/40 px-4 py-3">
                <p className="text-sm text-slate-700 dark:text-slate-300">
                  Área del dibujo: <strong className="text-slate-900 dark:text-white" data-area-dibujo>{formatearSuperficie(sector.areaPlantaM2)}</strong>
                </p>
                <Button variant="secondary" size="sm" className="min-h-11" onClick={() => onChange(aModoManual(sector))}>
                  Pasar a modo manual
                </Button>
              </div>
            ) : (
              <>
                <Input label="Largo (m)" type="number" inputMode="decimal" min="0" step="0.01"
                  value={valorCampo(sector.manual?.largoM)} onChange={(e) => setMedidas('largoM', e.target.value)} />
                <Input label="Ancho (m)" type="number" inputMode="decimal" min="0" step="0.01"
                  value={valorCampo(sector.manual?.anchoM)} onChange={(e) => setMedidas('anchoM', e.target.value)} />
              </>
            )}
            <Input label="Inclinación (°)" type="number" inputMode="decimal" min="0" max="60" step="0.5"
              value={valorCampo(sector.inclinacionGrados)} onChange={(e) => set({ inclinacionGrados: aNumero(e.target.value) })}
              helperText="Losa: 2°." />
            <Input label="Alto de babeta (m)" type="number" inputMode="decimal" min="0" max="1.5" step="0.05"
              value={valorCampo(sector.altoBabetaM)} onChange={(e) => set({ altoBabetaM: aNumero(e.target.value) })} />
            <Input label="Largo con parapeto (m)" type="number" inputMode="decimal" min="0" step="0.1"
              value={valorCampo(sector.perimetroConParapetoM)}
              onChange={(e) => set({ perimetroConParapetoM: aNumero(e.target.value), parapetoEditado: true })}
              helperText={sector.poligono && !sector.parapetoEditado
                ? 'Precargado con el perímetro del dibujo. Dejá solo los lados con parapeto (0 si no hay).'
                : 'Suma de los lados con parapeto. 0 si no hay.'}
              className="col-span-2" />
          </div>

          <details className="rounded-xl bg-slate-50 dark:bg-slate-700/40 px-4 py-3">
            <summary className="cursor-pointer text-sm font-medium text-slate-700 dark:text-slate-300">
              Medida de control (opcional)
            </summary>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Un lado medido con cinta o láser, para comparar con el dibujo o lo cargado.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Input label="Según el dibujo (m)" type="number" inputMode="decimal" min="0" step="0.01"
                value={valorCampo(sector.medidaControl?.esperadaM)}
                onChange={(e) => set({ medidaControl: { ...(sector.medidaControl || {}), esperadaM: aNumero(e.target.value) } })} />
              <Input label="Medido en obra (m)" type="number" inputMode="decimal" min="0" step="0.01"
                value={valorCampo(sector.medidaControl?.medidaM)}
                onChange={(e) => set({ medidaControl: { ...(sector.medidaControl || {}), medidaM: aNumero(e.target.value) } })} />
            </div>
          </details>

          {resumen.errores.length > 0 && (
            <ul role="alert" className="space-y-1 rounded-xl bg-red-50 dark:bg-red-900/20 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              {resumen.errores.map((e) => <li key={e}>{e}</li>)}
            </ul>
          )}
          {resumen.avisos.length > 0 && (
            <ul className="space-y-1 rounded-xl bg-amber-50 dark:bg-amber-900/20 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
              {resumen.avisos.map((a) => <li key={a}>{a}</li>)}
            </ul>
          )}

          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {resumen.m2ConMargen === null
                ? 'Completá los datos para calcular.'
                : <>Con margen: <strong className="text-slate-900 dark:text-white">{formatearSuperficie(redondearParaMostrar(resumen.m2ConMargen))}</strong>{!sector.incluido && ' (no entra)'}</>}
            </p>
            {puedeBorrar && (
              <Button variant="ghost" size="sm" onClick={onRemove}>Quitar sector</Button>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
};

const MedidorSectores = ({ sectores, onChange, margen, altoBabetaM, ubicacion, onUbicacionChange, textoBusqueda }) => {
  const total = superficieAPresupuestar(sectores, margen);
  const pctMargen = Math.round((margen || 0) * 100);
  const actualizar = (i, sector) => onChange(sectores.map((s, j) => (j === i ? sector : s)));

  return (
    <div className="space-y-4">
      <SeccionMapa
        sectores={sectores}
        onChange={onChange}
        crearSector={(n) => sectorInicial(n, altoBabetaM)}
        ubicacion={ubicacion}
        onUbicacionChange={onUbicacionChange}
        textoBusqueda={textoBusqueda}
      />

      {sectores.map((sector, i) => (
        <SectorCard
          key={sector.id}
          sector={sector}
          numero={i + 1}
          color={colorSector(i, sector.incluido)}
          margen={margen}
          onChange={(s) => actualizar(i, s)}
          onRemove={() => onChange(sectores.filter((_, j) => j !== i))}
          puedeBorrar={sectores.length > 1}
        />
      ))}

      <Button variant="secondary" fullWidth onClick={() => onChange([...sectores, sectorInicial(sectores.length + 1, altoBabetaM)])}>
        Agregar sector
      </Button>

      <Card title="Resumen de la medición">
        <div className="overflow-x-auto -mx-2">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500 dark:text-slate-400">
                <th className="px-2 py-2 font-medium">Sector</th>
                <th className="px-2 py-2 font-medium text-right">Planta</th>
                <th className="px-2 py-2 font-medium text-right hidden sm:table-cell">Real</th>
                <th className="px-2 py-2 font-medium text-right hidden sm:table-cell">Babeta</th>
                <th className="px-2 py-2 font-medium text-right">Con margen</th>
              </tr>
            </thead>
            <tbody>
              {sectores.map((s, i) => {
                const r = resumenSector(s, margen);
                const m = (v) => (v === null ? '—' : formatearSuperficie(v));
                return (
                  <tr key={s.id} className={`border-t border-slate-200 dark:border-slate-700 ${s.incluido ? '' : 'text-slate-400 line-through'}`}>
                    <td className="px-2 py-2">{i + 1}. {s.nombre || 'Sin nombre'}</td>
                    <td className="px-2 py-2 text-right whitespace-nowrap">{m(r.areaPlanta)}</td>
                    <td className="px-2 py-2 text-right whitespace-nowrap hidden sm:table-cell">{m(r.areaReal)}</td>
                    <td className="px-2 py-2 text-right whitespace-nowrap hidden sm:table-cell">{m(r.areaBabeta)}</td>
                    <td className="px-2 py-2 text-right whitespace-nowrap">{m(redondearParaMostrar(r.m2ConMargen))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex items-baseline justify-between border-t border-slate-200 dark:border-slate-700 pt-4">
          <span className="font-semibold text-slate-900 dark:text-white">A presupuestar</span>
          <span className="text-2xl font-bold text-primary-600 dark:text-primary-400" data-total-m2>
            {formatearSuperficie(redondearParaMostrar(total))}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Incluye {pctMargen}% a favor. Solo suman los sectores que entran en el trabajo.
        </p>
      </Card>
    </div>
  );
};

export default MedidorSectores;
