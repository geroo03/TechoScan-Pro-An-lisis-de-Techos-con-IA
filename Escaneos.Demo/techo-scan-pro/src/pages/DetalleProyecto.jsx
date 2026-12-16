import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import marcador2x from 'leaflet/dist/images/marker-icon-2x.png';
import marcador from 'leaflet/dist/images/marker-icon.png';
import sombraMarcador from 'leaflet/dist/images/marker-shadow.png';
import { useApp } from '../context/AppContext';
import { Card, Button, Input, Select, Loading } from '../components';
import {
  TIPOS_TECHO,
  CONDICIONES_TECHO,
  formatearFecha,
  formatearMoneda,
  formatearSuperficie
} from '../services/calculations';
import { ESTADOS, cambioDeEstado, fechaDelEstado } from '../services/estados';
import {
  TEXTO_DESCUENTO_PLAN,
  armarPresupuesto,
  datosVacios,
  leyendaCroquis,
  tablaCroquis,
  textoNumero
} from '../services/presupuestoPapel';
import { compartirPDF, enlaceWhatsApp, puedeCompartirArchivos, textoEnvio } from '../services/whatsapp';
import { enlacePanel, hayAlgoParaPanel } from '../services/panelAquaTech';

// Íconos del marcador desde el paquete de Leaflet (no desde un CDN: así andan sin señal)
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({ iconRetinaUrl: marcador2x, iconUrl: marcador, shadowUrl: sombraMarcador });

// Iconos
const ArrowLeftIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
  </svg>
);

const DownloadIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
  </svg>
);

const PrinterIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
  </svg>
);

const MapIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const PanelIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
  </svg>
);

const ShareIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
  </svg>
);

/** Imagen de /public como data URL para jsPDF (null si no hay o no carga) */
const cargarImagen = async (ruta) => {
  if (!ruta) return null;
  // Las rutas guardadas como "/logo-negro.png" son de public/: van relativas a donde está publicada la app
  const url = ruta.startsWith('/') && !ruta.startsWith('//') ? `${import.meta.env.BASE_URL}${ruta.slice(1)}` : ruta;
  try {
    const blob = await (await fetch(url)).blob();
    return await new Promise((resolve, reject) => {
      const lector = new FileReader();
      lector.onload = () => resolve(lector.result);
      lector.onerror = reject;
      lector.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
};

const m2 = (v) => (v === null || v === undefined ? '—' : formatearSuperficie(v));

/** Editor de una fila de materiales */
const FilaMaterial = ({ material, n, onChange, onRemove }) => (
  <div className="grid grid-cols-12 gap-2 items-end">
    <Input
      className="col-span-12 sm:col-span-6"
      label={`Material ${n}`}
      value={material.detalle}
      onChange={(e) => onChange({ ...material, detalle: e.target.value })}
      placeholder="Ej.: membrana 4 mm (rollo de 10 m²)"
    />
    <Input
      className="col-span-4 sm:col-span-2"
      label="Cantidad"
      type="number"
      inputMode="decimal"
      min="0"
      value={material.cantidad}
      onChange={(e) => onChange({ ...material, cantidad: e.target.value })}
    />
    <Input
      className="col-span-5 sm:col-span-3"
      label="Precio unitario"
      type="number"
      inputMode="numeric"
      min="0"
      value={material.precioUnitario}
      onChange={(e) => onChange({ ...material, precioUnitario: e.target.value })}
    />
    <Button className="col-span-3 sm:col-span-1" variant="ghost" onClick={onRemove} aria-label={`Quitar material ${n}`}>
      Quitar
    </Button>
  </div>
);

const DetalleProyecto = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { obtenerProyecto, actualizarProyecto, showToast, configuracion } = useApp();

  const [proyecto, setProyecto] = useState(null);
  const [datos, setDatos] = useState(datosVacios());
  const [loading, setLoading] = useState(true);
  const [ocupado, setOcupado] = useState(''); // 'pdf' | 'whatsapp' | 'anexo'
  const [croquis, setCroquis] = useState({ estado: 'cargando', valor: null });
  const [plano, setPlano] = useState(null);
  const recursos = useRef(null); // promesa con { pdf, logo, croquis }

  useEffect(() => {
    const data = obtenerProyecto(id);
    if (data) {
      setProyecto(data);
      setDatos({ ...datosVacios(), ...(data.datosPresupuesto || {}) });
    } else {
      showToast('Proyecto no encontrado', 'error');
      navigate('/proyectos');
    }
    setLoading(false);
  }, [id]);

  // Se preparan jsPDF, el logo y el croquis apenas abre la página: así, al tocar "Enviar por
  // WhatsApp", el PDF sale enseguida y el celular deja abrir la hoja de compartir.
  useEffect(() => {
    if (!proyecto) return undefined;
    let vigente = true;
    const hayDibujo = (proyecto.sectores || []).some((s) => s.poligono);
    const promesaCroquis = hayDibujo
      ? import('../services/croquis')
        .then((m) => m.dibujarCroquis({
          sectores: proyecto.sectores,
          ubicacion: proyecto.ubicacion,
          claveEsri: import.meta.env.VITE_ESRI_API_KEY
        }))
        .catch((error) => {
          console.error('Error dibujando el croquis:', error);
          return null;
        })
      : Promise.resolve(null);
    promesaCroquis.then((valor) => vigente && setCroquis({ estado: 'listo', valor }));
    // Plano estilo arquitectura (dibujados y medidos a mano), con el rótulo del presupuesto
    const base = armarPresupuesto(proyecto, configuracion);
    const promesaPlano = import('../services/planoTecho')
      .then((m) => m.dibujarPlano({
        sectores: proyecto.sectores,
        margen: proyecto.margen,
        datos: {
          cliente: base.cliente?.nombre,
          direccion: base.direccion,
          numero: textoNumero(base.numero),
          fecha: base.fecha ? formatearFecha(base.fecha) : ''
        }
      }))
      .catch((error) => {
        console.error('Error dibujando el plano:', error);
        return null;
      });
    promesaPlano.then((valor) => vigente && setPlano(valor));
    recursos.current = Promise.all([
      import('../services/pdfPresupuesto'),
      cargarImagen(configuracion?.empresa?.logo),
      promesaCroquis,
      promesaPlano
    ]).then(([pdf, logo, imagenCroquis, imagenPlano]) => ({ pdf, logo, croquis: imagenCroquis, plano: imagenPlano }));
    return () => { vigente = false; };
  }, [proyecto?.id]);

  // Autoguardado de los datos del presupuesto (medio segundo después de dejar de escribir)
  const primerGuardado = useRef(true);
  useEffect(() => {
    if (!proyecto) return undefined;
    if (primerGuardado.current) {
      primerGuardado.current = false;
      return undefined;
    }
    const t = setTimeout(() => {
      const actualizado = actualizarProyecto(id, { datosPresupuesto: datos }, { silencioso: true });
      if (actualizado) setProyecto(actualizado);
    }, 500);
    return () => clearTimeout(t);
  }, [datos]);

  const proyectoActual = useMemo(() => (proyecto ? { ...proyecto, datosPresupuesto: datos } : null), [proyecto, datos]);
  const modelo = useMemo(() => (proyectoActual ? armarPresupuesto(proyectoActual, configuracion) : null), [proyectoActual, configuracion]);
  const tabla = useMemo(() => (proyecto ? tablaCroquis(proyecto) : []), [proyecto]);

  const setDato = (campo, valor) => setDatos((prev) => ({ ...prev, [campo]: valor }));
  const setMaterial = (i, m) => setDatos((prev) => ({ ...prev, materiales: prev.materiales.map((x, j) => (j === i ? m : x)) }));

  const cambiarEstado = (estado) => {
    const cambio = cambioDeEstado(proyecto, estado);
    if (!cambio) return;
    const actualizado = actualizarProyecto(id, { ...cambio, datosPresupuesto: datos });
    if (actualizado) setProyecto(actualizado);
  };

  const avisarFaltantes = () => {
    showToast(`No se puede generar el PDF. Falta: ${modelo.faltantes.join(' ')}`, 'error', 10000);
  };

  /** Arma el PDF con lo que hay en pantalla. Devuelve { doc, nombre }. */
  const construirPDF = async (soloAnexo = false) => {
    const { pdf, logo, croquis: imagenCroquis, plano: imagenPlano } = await recursos.current;
    const doc = pdf.generarPDF({
      modelo,
      tabla,
      croquis: imagenCroquis,
      plano: imagenPlano,
      empresa: configuracion?.empresa || {},
      logo,
      leyenda: leyendaCroquis(proyecto.margen, configuracion?.presupuesto?.toleranciaPct),
      soloAnexo
    });
    return { doc, nombre: pdf.nombreArchivo(modelo, soloAnexo) };
  };

  const handleDescargar = async (soloAnexo = false) => {
    if (!soloAnexo && !modelo.completo) return avisarFaltantes();
    setOcupado(soloAnexo ? 'anexo' : 'pdf');
    try {
      const { doc, nombre } = await construirPDF(soloAnexo);
      doc.save(nombre);
      showToast(soloAnexo ? 'Croquis descargado para imprimir como anexo' : 'PDF descargado', 'success');
    } catch (error) {
      console.error('Error generando PDF:', error);
      showToast('Error al generar el PDF', 'error');
    } finally {
      setOcupado('');
    }
  };

  const handleWhatsApp = async () => {
    if (!modelo.completo) return avisarFaltantes();
    const compartible = puedeCompartirArchivos();
    // En la compu no se puede adjuntar el PDF: se abre WhatsApp ya (si no, el navegador bloquea la ventana)
    const ventana = compartible ? null : window.open('', '_blank');
    setOcupado('whatsapp');
    try {
      const { doc, nombre } = await construirPDF();
      const texto = textoEnvio({
        cliente: proyecto.cliente?.nombre,
        numero: textoNumero(proyecto.numero),
        empresa: configuracion?.empresa?.nombre
      });
      const resultado = compartible ? await compartirPDF(doc.output('blob'), nombre, texto) : 'no-soportado';
      if (resultado === 'cancelado') return;
      if (resultado === 'no-soportado') {
        doc.save(nombre);
        const url = enlaceWhatsApp(proyecto.cliente?.telefono, texto);
        if (ventana) ventana.location.href = url;
        else window.open(url, '_blank', 'noopener');
        showToast('Se descargó el PDF: adjuntalo en el chat de WhatsApp que se abrió.', 'info', 8000);
      }
      if (proyecto.estado === 'borrador') cambiarEstado('enviado');
    } catch (error) {
      ventana?.close();
      console.error('Error enviando por WhatsApp:', error);
      showToast('No se pudo preparar el envío', 'error');
    } finally {
      setOcupado('');
    }
  };

  // Abre el panel de presupuestos de AquaTech con la medición cargada (Martín revisa precios y lo manda desde ahí)
  const handlePanel = () => {
    if (!hayAlgoParaPanel(modelo)) {
      showToast('Incluí al menos un sector con m² (o un material) para pasarlo al panel.', 'error', 8000);
      return;
    }
    window.open(enlacePanel(modelo), '_blank', 'noopener');
  };

  if (loading) {
    return <Loading text="Cargando proyecto..." />;
  }

  if (!proyecto) {
    return null;
  }

  const tipoTecho = TIPOS_TECHO.find(t => t.id === proyecto.techo?.tipo);
  const condicion = CONDICIONES_TECHO.find(c => c.id === proyecto.techo?.condicion);
  const fechaEstado = fechaDelEstado(proyecto);
  const pctMargen = Math.round((proyecto.margen ?? 0.2) * 100);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => navigate('/proyectos')} icon={ArrowLeftIcon}>
            Volver
          </Button>
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wider text-slate-500 dark:text-slate-400">
              PRESUPUESTO N° {textoNumero(proyecto.numero)} · {formatearFecha(proyecto.fechaCreacion)}
            </p>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white truncate">
              {proyecto.cliente?.nombre || 'Proyecto sin nombre'}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 truncate">
              {proyecto.ubicacion?.direccion || 'Sin dirección'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div>
            <Select
              label="Estado"
              value={proyecto.estado}
              onChange={(e) => cambiarEstado(e.target.value)}
              options={ESTADOS.map(e => ({ value: e.id, label: e.nombre }))}
              className="w-40"
            />
            {fechaEstado && (
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">desde el {formatearFecha(fechaEstado)}</p>
            )}
          </div>
          <Button onClick={handleWhatsApp} loading={ocupado === 'whatsapp'} disabled={Boolean(ocupado)} icon={ShareIcon}>
            Enviar por WhatsApp
          </Button>
          <Button variant="secondary" onClick={() => handleDescargar(false)} loading={ocupado === 'pdf'} disabled={Boolean(ocupado)} icon={DownloadIcon}>
            Descargar PDF
          </Button>
          <Button variant="secondary" onClick={() => handleDescargar(true)} loading={ocupado === 'anexo'} disabled={Boolean(ocupado)} icon={PrinterIcon}>
            Croquis (anexo)
          </Button>
          <Button variant="secondary" onClick={handlePanel} disabled={Boolean(ocupado)} icon={PanelIcon} title="Abre el panel de presupuestos de AquaTech con esta medición">
            Pasar al panel
          </Button>
        </div>
      </div>

      {modelo.faltantes.length > 0 && (
        <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-900/20 dark:text-amber-200">
          <p className="font-semibold">Para generar el PDF falta:</p>
          <ul className="mt-1 list-disc pl-5 space-y-0.5">
            {modelo.faltantes.map((f) => <li key={f}>{f}</li>)}
          </ul>
        </div>
      )}

      {/* Grid principal */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Columna izquierda - Info */}
        <div className="space-y-6">
          <Card title="Cliente">
            <div className="space-y-2">
              <p className="font-semibold text-slate-900 dark:text-white">{proyecto.cliente?.nombre}</p>
              {proyecto.cliente?.telefono && (
                <p className="text-sm text-slate-600 dark:text-slate-300">Tel: {proyecto.cliente.telefono}</p>
              )}
              {proyecto.cliente?.email && (
                <p className="text-sm text-slate-600 dark:text-slate-300">Email: {proyecto.cliente.email}</p>
              )}
            </div>
          </Card>

          <Card title="Techo">
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Tipo</span>
                <span className="font-medium text-slate-900 dark:text-white">
                  {tipoTecho?.icono} {tipoTecho?.nombre}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Condición</span>
                <span
                  className="font-medium px-2 py-0.5 rounded"
                  style={{ backgroundColor: `${condicion?.color}20`, color: condicion?.color }}
                >
                  {condicion?.nombre}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Superficie</span>
                <span className="font-bold text-primary-600 dark:text-primary-400">
                  {formatearSuperficie(proyecto.superficie || 0)}
                </span>
              </div>
            </div>
          </Card>

          <Card className="bg-gradient-to-br from-primary-600 to-primary-800 border-0">
            <div className="text-white">
              <p className="text-sm opacity-80">Total del presupuesto</p>
              <p className="text-3xl font-bold mt-1" data-total-presupuesto>
                {formatearMoneda(modelo.total)}
              </p>
              <div className="mt-4 pt-4 border-t border-white/20 text-sm space-y-1">
                <p className="opacity-70">Garantía</p>
                <p className="font-semibold">{modelo.garantia || '—'}</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Presupuesto */}
        <div className="lg:col-span-2 space-y-6">
          <Card title="Presupuesto">
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      className="h-5 w-5 rounded border-slate-300"
                      checked={datos.clientePlan}
                      onChange={(e) => setDato('clientePlan', e.target.checked)}
                    />
                    Cliente del Plan de Mantenimiento
                  </label>
                  {datos.clientePlan && (
                    <Input label="Vivienda N°" value={datos.vivienda} onChange={(e) => setDato('vivienda', e.target.value)} required />
                  )}
                </div>
                <Input label="Plazo estimado" value={datos.plazo} onChange={(e) => setDato('plazo', e.target.value)} placeholder="Ej.: 3 días hábiles" />
                <Input
                  label="Forma de pago"
                  value={datos.formaPago}
                  onChange={(e) => setDato('formaPago', e.target.value)}
                  placeholder={configuracion?.presupuesto?.formaPagoHabitual || 'Ej.: 50% al inicio y 50% al terminar'}
                />
                <Input label="Inicio estimado" type="date" value={datos.inicioEstimado} onChange={(e) => setDato('inicioEstimado', e.target.value)} />
              </div>

              {modelo.trabajoARealizar.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Trabajo a realizar</h3>
                  <ul className="mt-1 text-sm text-slate-700 dark:text-slate-300 space-y-0.5">
                    {modelo.trabajoARealizar.map((t) => <li key={t}>{t}</li>)}
                  </ul>
                </div>
              )}

              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Mano de obra</h3>
                <div className="overflow-x-auto -mx-2">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-slate-500 dark:text-slate-400">
                        <th className="px-2 py-2 font-medium">Detalle</th>
                        <th className="px-2 py-2 font-medium text-right">Cantidad</th>
                        <th className="px-2 py-2 font-medium text-right hidden sm:table-cell">Precio unitario</th>
                        <th className="px-2 py-2 font-medium text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {modelo.filasManoDeObra.map((f) => (
                        <tr key={f.detalle} className="border-t border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white">
                          <td className="px-2 py-2">{f.detalle}</td>
                          <td className="px-2 py-2 text-right whitespace-nowrap">{m2(f.cantidad)}</td>
                          <td className="px-2 py-2 text-right whitespace-nowrap hidden sm:table-cell">{formatearMoneda(f.precioUnitario)}</td>
                          <td className="px-2 py-2 text-right whitespace-nowrap">{formatearMoneda(f.subtotal)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="text-slate-900 dark:text-white">
                      <tr className="border-t border-slate-300 dark:border-slate-600">
                        <td className="px-2 py-2 font-medium" colSpan={2}>Subtotal mano de obra</td>
                        <td className="hidden sm:table-cell" />
                        <td className="px-2 py-2 text-right whitespace-nowrap">{formatearMoneda(modelo.subtotalManoDeObra)}</td>
                      </tr>
                      {datos.clientePlan && (
                        <tr>
                          <td className="px-2 py-2 text-slate-600 dark:text-slate-300" colSpan={2}>{TEXTO_DESCUENTO_PLAN}</td>
                          <td className="hidden sm:table-cell" />
                          <td className="px-2 py-2 text-right whitespace-nowrap">− {formatearMoneda(modelo.descuento)}</td>
                        </tr>
                      )}
                      <tr className="font-semibold">
                        <td className="px-2 py-2" colSpan={2}>Total mano de obra</td>
                        <td className="hidden sm:table-cell" />
                        <td className="px-2 py-2 text-right whitespace-nowrap">{formatearMoneda(modelo.totalManoDeObra)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-baseline justify-between">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Materiales</h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400">Van aparte de la mano de obra. Opcional.</span>
                </div>
                {datos.materiales.map((m, i) => (
                  <FilaMaterial
                    key={i}
                    n={i + 1}
                    material={m}
                    onChange={(nuevo) => setMaterial(i, nuevo)}
                    onRemove={() => setDato('materiales', datos.materiales.filter((_, j) => j !== i))}
                  />
                ))}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setDato('materiales', [...datos.materiales, { detalle: '', cantidad: '', precioUnitario: '' }])}
                >
                  Agregar material
                </Button>
                <div className="flex justify-between text-sm text-slate-900 dark:text-white">
                  <span>Total materiales</span>
                  <span>{formatearMoneda(modelo.totalMateriales)}</span>
                </div>
              </div>

              {modelo.iva && (
                <div className="flex justify-between text-sm text-slate-900 dark:text-white">
                  <span>IVA ({modelo.iva.porcentaje}%)</span>
                  <span>{formatearMoneda(modelo.iva.monto)}</span>
                </div>
              )}
              <div className="flex items-baseline justify-between border-t border-slate-200 dark:border-slate-700 pt-4">
                <span className="font-semibold text-slate-900 dark:text-white">Total del presupuesto</span>
                <span className="text-2xl font-bold text-primary-600 dark:text-primary-400">{formatearMoneda(modelo.total)}</span>
              </div>
            </div>
          </Card>

          {/* Croquis */}
          {tabla.length > 0 && (
            <Card title="Croquis del área a tratar">
              {plano?.imagen && (
                <img
                  src={plano.imagen}
                  width={plano.ancho}
                  height={plano.alto}
                  alt="Plano aproximado del techo con las medidas de cada lado"
                  className="w-full h-auto rounded-xl border border-slate-200 dark:border-slate-700 mb-3"
                  data-plano
                />
              )}
              {croquis.estado === 'cargando' && (
                <p className="text-sm text-slate-500 dark:text-slate-400">Armando el croquis…</p>
              )}
              {croquis.valor?.imagen && (
                <img
                  src={croquis.valor.imagen}
                  alt="Foto aérea con los sectores numerados"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700"
                />
              )}
              {croquis.estado === 'listo' && croquis.valor && !croquis.valor.conFoto && (
                <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
                  No cargó la foto aérea: el croquis va con los sectores sobre fondo blanco.
                </p>
              )}
              <div className="overflow-x-auto -mx-2 mt-3">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-slate-500 dark:text-slate-400">
                      <th className="px-2 py-2 font-medium">Sector</th>
                      <th className="px-2 py-2 font-medium">Entra</th>
                      <th className="px-2 py-2 font-medium text-right hidden sm:table-cell">Planta</th>
                      <th className="px-2 py-2 font-medium text-right hidden sm:table-cell">Babeta</th>
                      <th className="px-2 py-2 font-medium text-right">Con margen</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tabla.map((f) => (
                      <tr key={f.n} className={`border-t border-slate-200 dark:border-slate-700 ${f.incluido ? 'text-slate-900 dark:text-white' : 'text-slate-400 line-through'}`}>
                        <td className="px-2 py-2">{f.n}. {f.nombre}{f.dibujado ? '' : ' (a mano)'}</td>
                        <td className="px-2 py-2">{f.incluido ? 'Sí' : 'No'}</td>
                        <td className="px-2 py-2 text-right whitespace-nowrap hidden sm:table-cell">{m2(f.planta)}</td>
                        <td className="px-2 py-2 text-right whitespace-nowrap hidden sm:table-cell">{m2(f.babeta)}</td>
                        <td className="px-2 py-2 text-right whitespace-nowrap">{m2(f.m2ConMargen)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Los m² incluyen {pctMargen}% a favor. Solo se cobran los sectores que entran.
              </p>
            </Card>
          )}

          {/* Mapa */}
          <Card title="Ubicación" icon={MapIcon}>
            <div className="h-64 rounded-xl overflow-hidden">
              <MapContainer
                center={[proyecto.ubicacion?.lat ?? -31.4201, proyecto.ubicacion?.lng ?? -64.1888]}
                zoom={15}
                style={{ height: '100%', width: '100%' }}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <Marker position={[proyecto.ubicacion?.lat ?? -31.4201, proyecto.ubicacion?.lng ?? -64.1888]}>
                  <Popup>
                    <strong>{proyecto.cliente?.nombre}</strong><br />
                    {proyecto.ubicacion?.direccion}
                  </Popup>
                </Marker>
              </MapContainer>
            </div>
          </Card>
        </div>
      </div>

      {/* Imagen si existe */}
      {proyecto.imagen && (
        <Card title="Imagen del Techo">
          <img
            src={proyecto.imagen}
            alt="Techo"
            className="w-full max-h-96 object-cover rounded-xl"
          />
        </Card>
      )}
    </div>
  );
};

export default DetalleProyecto;
