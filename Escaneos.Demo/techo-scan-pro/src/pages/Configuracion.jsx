import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { Card, Button, Input } from '../components';
import { SISTEMAS, textoGarantia } from '../services/calculations';
import { configuracionPorDefecto } from '../services/storage';

// Iconos
const SaveIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
  </svg>
);

const BuildingIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
  </svg>
);

const CurrencyIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const BellIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
  </svg>
);

const Configuracion = () => {
  const { configuracion, actualizarConfiguracion, showToast, exportarRespaldo, importarRespaldo, exportarCSV } = useApp();
  const archivoRespaldo = useRef(null);
  const [formData, setFormData] = useState(() => configuracion || configuracionPorDefecto());
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (configuracion) {
      setFormData(configuracion);
    }
  }, [configuracion]);

  const handleChange = (seccion, campo, valor) => {
    setFormData(prev => ({
      ...prev,
      [seccion]: {
        ...prev[seccion],
        [campo]: valor
      }
    }));
  };

  // Vacío = sin precio (null): la app no calcula el total hasta que se cargue
  const setPrecio = (id, valor) => {
    const numero = valor === '' ? null : Number(valor);
    setFormData(prev => ({
      ...prev,
      precios: { ...prev.precios, sistemas: { ...prev.precios.sistemas, [id]: Number.isFinite(numero) ? numero : null } }
    }));
  };

  const handleGuardar = async () => {
    setGuardando(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 500)); // Simular delay
      actualizarConfiguracion(formData);
    } catch (error) {
      showToast('Error al guardar configuración', 'error');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white">
            Configuración
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Datos de la empresa, precios y respaldo
          </p>
        </div>
        
        <Button onClick={handleGuardar} loading={guardando} icon={SaveIcon}>
          Guardar Cambios
        </Button>
      </div>

      {/* Datos de Empresa */}
      <Card title="Datos de Empresa" subtitle="Información que aparece en los reportes" icon={BuildingIcon}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Nombre de la Empresa"
            value={formData.empresa.nombre}
            onChange={(e) => handleChange('empresa', 'nombre', e.target.value)}
            placeholder="Ej: AquaTech Solutions"
          />
          <Input
            label="Responsable (firma los presupuestos)"
            value={formData.empresa.responsable || ''}
            onChange={(e) => handleChange('empresa', 'responsable', e.target.value)}
          />
          <Input
            label="Web"
            value={formData.empresa.web || ''}
            onChange={(e) => handleChange('empresa', 'web', e.target.value)}
          />
          <Input
            label="Instagram"
            value={formData.empresa.instagram || ''}
            onChange={(e) => handleChange('empresa', 'instagram', e.target.value)}
          />
          <Input
            label="Teléfono"
            value={formData.empresa.telefono}
            onChange={(e) => handleChange('empresa', 'telefono', e.target.value)}
            placeholder="Ej: 351 612-3456"
          />
          <Input
            label="Correo Electrónico"
            type="email"
            value={formData.empresa.email}
            onChange={(e) => handleChange('empresa', 'email', e.target.value)}
            placeholder="Ej: contacto@empresa.com"
          />
          <Input
            label="Dirección"
            value={formData.empresa.direccion}
            onChange={(e) => handleChange('empresa', 'direccion', e.target.value)}
            placeholder="Vacía: no se muestra"
            helperText="AquaTech trabaja a domicilio: si queda vacía, no sale en el PDF."
          />
        </div>
      </Card>

      {/* Condición fiscal */}
      <Card title="Condición fiscal" subtitle="La define el contador. Sin porcentaje de IVA, el presupuesto no suma IVA." icon={BuildingIcon}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block">
            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Condición</span>
            <select
              value={formData.fiscal?.condicion || ''}
              onChange={(e) => handleChange('fiscal', 'condicion', e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              <option value="">Sin definir</option>
              <option value="monotributo">Monotributo</option>
              <option value="responsable_inscripto">Responsable inscripto</option>
              <option value="exento">Exento</option>
            </select>
          </label>
          <Input
            label="IVA a discriminar (%)"
            type="number"
            inputMode="decimal"
            min="0"
            value={formData.fiscal?.ivaPorcentaje ?? ''}
            onChange={(e) => handleChange('fiscal', 'ivaPorcentaje', e.target.value === '' ? null : Number(e.target.value))}
            placeholder="Vacío: no se suma"
          />
        </div>
      </Card>

      {/* Precios de mano de obra por sistema */}
      <Card
        title="Precios de mano de obra"
        subtitle="Pesos por m², para techos vírgenes. Vacío = sin precio: la app lo pide antes de calcular el total."
        icon={CurrencyIcon}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SISTEMAS.map((sistema) => (
            <Input
              key={sistema.id}
              label={sistema.nombre}
              type="number"
              inputMode="numeric"
              min="0"
              value={formData.precios?.sistemas?.[sistema.id] ?? ''}
              onChange={(e) => setPrecio(sistema.id, e.target.value)}
              placeholder="Sin precio"
              helperText={`Garantía: ${textoGarantia(sistema.garantia)}`}
            />
          ))}
        </div>
        <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
          Los materiales no se calculan solos: se cargan aparte en cada presupuesto.
        </p>
      </Card>

      {/* Medición */}
      <Card title="Medición" subtitle="Valores con los que arranca cada sector del medidor." icon={CurrencyIcon}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Margen a favor (%)"
            type="number"
            inputMode="decimal"
            min="0"
            value={formData.medicion?.margen == null ? '' : Math.round(formData.medicion.margen * 1000) / 10}
            onChange={(e) => handleChange('medicion', 'margen', e.target.value === '' ? null : Number(e.target.value) / 100)}
            helperText="Se suma a los m² medidos y se aclara en el presupuesto."
          />
          <Input
            label="Alto de babeta (m)"
            type="number"
            inputMode="decimal"
            min="0"
            max="1.5"
            step="0.05"
            value={formData.medicion?.altoBabetaM ?? ''}
            onChange={(e) => handleChange('medicion', 'altoBabetaM', e.target.value === '' ? null : Number(e.target.value))}
            helperText="Subida de la impermeabilización sobre el parapeto. Se puede cambiar en cada sector."
          />
        </div>
      </Card>

      <Card title="Presupuesto" subtitle="Datos fijos del PDF que se manda al cliente." icon={CurrencyIcon}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label="Validez (días)"
            type="number"
            inputMode="numeric"
            min="1"
            value={formData.presupuesto?.validezDias ?? ''}
            onChange={(e) => handleChange('presupuesto', 'validezDias', e.target.value === '' ? null : Number(e.target.value))}
            helperText="El modelo en papel dice 7 días."
          />
          <Input
            label="Tolerancia de medición (%)"
            type="number"
            inputMode="decimal"
            min="0"
            value={formData.presupuesto?.toleranciaPct ?? ''}
            onChange={(e) => handleChange('presupuesto', 'toleranciaPct', e.target.value === '' ? null : Number(e.target.value))}
            helperText="Diferencia con la medición en obra antes de ajustar el precio. Vacío: queda en blanco en el croquis."
          />
          <Input
            label="Forma de pago habitual"
            value={formData.presupuesto?.formaPagoHabitual ?? ''}
            onChange={(e) => handleChange('presupuesto', 'formaPagoHabitual', e.target.value)}
            helperText="Se usa si el presupuesto no tiene otra."
          />
        </div>
      </Card>

      {/* Respaldo */}
      <Card title="Respaldo" subtitle="Los datos viven solo en este navegador: si se borran, se pierden." icon={SaveIcon}>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Descargá un respaldo cada tanto y guardalo en Drive o mandátelo por WhatsApp. Al importarlo, los proyectos
          del archivo se suman a los que ya hay (si un proyecto está en los dos, queda el del archivo).
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button onClick={exportarRespaldo} icon={SaveIcon}>Descargar respaldo</Button>
          <Button variant="secondary" onClick={() => archivoRespaldo.current?.click()}>Importar respaldo</Button>
          <Button variant="secondary" onClick={exportarCSV}>Exportar planilla (CSV)</Button>
          <input
            ref={archivoRespaldo}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) importarRespaldo(f); e.target.value = ''; }}
          />
        </div>
      </Card>

      {/* Notificaciones */}
      <Card title="Notificaciones" subtitle="Preferencias de alertas" icon={BellIcon}>
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
            <div>
              <p className="font-medium text-slate-900 dark:text-white">Notificaciones por Email</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Recibir actualizaciones y reportes por correo
              </p>
            </div>
            <button
              onClick={() => handleChange('notificaciones', 'email', !formData.notificaciones.email)}
              role="switch"
              aria-checked={Boolean(formData.notificaciones.email)}
              aria-label="Notificaciones por email"
              className={`relative w-12 h-6 rounded-full transition-colors ${
                formData.notificaciones.email 
                  ? 'bg-primary-600' 
                  : 'bg-slate-300 dark:bg-slate-600'
              }`}
            >
              <span 
                className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${
                  formData.notificaciones.email ? 'left-7' : 'left-1'
                }`} 
              />
            </button>
          </div>
          
          <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
            <div>
              <p className="font-medium text-slate-900 dark:text-white">Notificaciones Push</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Alertas en tiempo real en el navegador
              </p>
            </div>
            <button
              onClick={() => handleChange('notificaciones', 'push', !formData.notificaciones.push)}
              role="switch"
              aria-checked={Boolean(formData.notificaciones.push)}
              aria-label="Notificaciones push"
              className={`relative w-12 h-6 rounded-full transition-colors ${
                formData.notificaciones.push 
                  ? 'bg-primary-600' 
                  : 'bg-slate-300 dark:bg-slate-600'
              }`}
            >
              <span 
                className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${
                  formData.notificaciones.push ? 'left-7' : 'left-1'
                }`} 
              />
            </button>
          </div>
        </div>
      </Card>

      {/* Información del sistema */}
      <Card padding="lg" className="bg-slate-50 dark:bg-slate-800/50">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center flex-shrink-0">
            <svg className="w-6 h-6 text-primary-600 dark:text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-white">Medidor y presupuestos de AquaTech</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Los datos se guardan solo en este navegador. Exportá un respaldo cada tanto.
            </p>
            <div className="flex gap-4 mt-3 text-sm">
              <span className="text-slate-500 dark:text-slate-400">
                React + Vite + Tailwind
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                Leaflet
              </span>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default Configuracion;
