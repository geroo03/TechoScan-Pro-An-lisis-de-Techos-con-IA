import React from 'react';
import Card from './Card';
import Button from './Button';
import Input from './Input';
import {
  m2Total,
  redondearParaMostrar,
  resumenSector,
  sectorManual,
} from '../services/medicion';
import { formatearSuperficie } from '../services/calculations';

/**
 * Medidor por sectores, modo manual (largo × ancho cargados a mano: sin señal o techo tapado).
 * Cada sector: inclinación, tramos con parapeto, alto de babeta, medida de control y si entra
 * en el trabajo. Las fórmulas están en services/medicion.js. El dibujo sobre el mapa (etapa 2)
 * se suma como otra forma de cargar el área del mismo sector.
 */

// Número de un campo: vacío o inválido = NaN, para que validarSector lo marque.
const aNumero = (valor) => (valor === '' || valor === null ? NaN : Number(valor));
const valorCampo = (n) => (Number.isFinite(n) ? n : '');
const idNuevo = () => `sector-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export const sectorInicial = (n, altoBabetaM) =>
  sectorManual({ n, largo: 10, ancho: 10, id: idNuevo(), ...(Number.isFinite(altoBabetaM) ? { altoBabetaM } : {}) });

/**
 * m² que van al presupuesto: suma de los sectores incluidos, con margen, redondeada hacia arriba a
 * 0,5 m². Es la misma cifra que se muestra, así "134,5 m² × precio" coincide con el subtotal.
 */
export const superficieAPresupuestar = (sectores, margen) => redondearParaMostrar(m2Total(sectores, margen) ?? 0) ?? 0;

/** Si hay que frenar el asistente: algún sector incluido con errores o nada para presupuestar. */
export const sectoresListos = (sectores, margen) => {
  const incluidos = sectores.filter((s) => s.incluido);
  return incluidos.length > 0 && incluidos.every((s) => resumenSector(s, margen).errores.length === 0);
};

const SectorCard = ({ sector, numero, margen, onChange, onRemove, puedeBorrar }) => {
  const resumen = resumenSector(sector, margen);
  const set = (patch) => onChange({ ...sector, ...patch });
  const setMedidas = (campo, valor) => {
    const manual = { ...(sector.manual || {}), [campo]: aNumero(valor) };
    const largo = manual.largoM;
    const ancho = manual.anchoM;
    set({
      manual,
      areaPlantaM2: largo * ancho,
      // El parapeto sigue al rectángulo mientras no se haya cambiado a mano
      ...(sector.parapetoEditado ? {} : { perimetroConParapetoM: 2 * (largo + ancho) }),
    });
  };

  return (
    <Card padding="md">
      <div className="flex items-start gap-3">
        <span className="mt-1 w-8 h-8 shrink-0 rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 flex items-center justify-center text-sm font-bold">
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
            <Input label="Largo (m)" type="number" inputMode="decimal" min="0" step="0.01"
              value={valorCampo(sector.manual?.largoM)} onChange={(e) => setMedidas('largoM', e.target.value)} />
            <Input label="Ancho (m)" type="number" inputMode="decimal" min="0" step="0.01"
              value={valorCampo(sector.manual?.anchoM)} onChange={(e) => setMedidas('anchoM', e.target.value)} />
            <Input label="Inclinación (°)" type="number" inputMode="decimal" min="0" max="60" step="0.5"
              value={valorCampo(sector.inclinacionGrados)} onChange={(e) => set({ inclinacionGrados: aNumero(e.target.value) })}
              helperText="Losa: 2°." />
            <Input label="Alto de babeta (m)" type="number" inputMode="decimal" min="0" max="1.5" step="0.05"
              value={valorCampo(sector.altoBabetaM)} onChange={(e) => set({ altoBabetaM: aNumero(e.target.value) })} />
            <Input label="Largo con parapeto (m)" type="number" inputMode="decimal" min="0" step="0.1"
              value={valorCampo(sector.perimetroConParapetoM)}
              onChange={(e) => set({ perimetroConParapetoM: aNumero(e.target.value), parapetoEditado: true })}
              helperText="Suma de los lados con parapeto. 0 si no hay." className="col-span-2" />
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

const MedidorSectores = ({ sectores, onChange, margen, altoBabetaM }) => {
  const total = superficieAPresupuestar(sectores, margen);
  const pctMargen = Math.round((margen || 0) * 100);
  const actualizar = (i, sector) => onChange(sectores.map((s, j) => (j === i ? sector : s)));

  return (
    <div className="space-y-4">
      {sectores.map((sector, i) => (
        <SectorCard
          key={sector.id}
          sector={sector}
          numero={i + 1}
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
                    <td className="px-2 py-2 text-right whitespace-nowrap">{m(r.m2ConMargen)}</td>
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
