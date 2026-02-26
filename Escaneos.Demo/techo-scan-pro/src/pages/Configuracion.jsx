import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Card, Button, Input } from '../components';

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
  const { configuracion, actualizarConfiguracion, showToast } = useApp();
  const [formData, setFormData] = useState({
    empresa: {
      nombre: '',
      direccion: '',
      telefono: '',
      email: '',
      logo: null
    },
    precios: {
      manoDeObra: 150,
      margen: 20,
      iva: 16
    },
    notificaciones: {
      email: true,
      push: false
    }
  });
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
            Personaliza tu sistema TechoScan Pro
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
            placeholder="Ej: TechoScan Pro"
          />
          <Input
            label="Teléfono"
            value={formData.empresa.telefono}
            onChange={(e) => handleChange('empresa', 'telefono', e.target.value)}
            placeholder="Ej: +52 555 123 4567"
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
            placeholder="Ej: Av. Principal #123"
          />
        </div>
      </Card>

      {/* Precios y Tarifas */}
      <Card title="Precios y Tarifas" subtitle="Configuración de costos base" icon={CurrencyIcon}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label="Mano de Obra (por m²)"
            type="number"
            value={formData.precios.manoDeObra}
            onChange={(e) => handleChange('precios', 'manoDeObra', Number(e.target.value))}
            helperText="Costo base de mano de obra por metro cuadrado"
          />
          <Input
            label="Margen de Ganancia (%)"
            type="number"
            value={formData.precios.margen}
            onChange={(e) => handleChange('precios', 'margen', Number(e.target.value))}
            helperText="Porcentaje de ganancia sobre el costo"
          />
          <Input
            label="IVA (%)"
            type="number"
            value={formData.precios.iva}
            onChange={(e) => handleChange('precios', 'iva', Number(e.target.value))}
            helperText="Impuesto al valor agregado"
          />
        </div>
        
        {/* Preview de cálculo */}
        <div className="mt-6 p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
          <h4 className="font-medium text-slate-900 dark:text-white mb-2">Vista Previa de Cálculo</h4>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Para un trabajo de 100m² con costo de materiales de $5,000:
          </p>
          <div className="mt-3 space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-300">Materiales:</span>
              <span className="font-medium text-slate-900 dark:text-white">$5,000</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-300">Mano de Obra (100m² x ${formData.precios.manoDeObra}):</span>
              <span className="font-medium text-slate-900 dark:text-white">${(100 * formData.precios.manoDeObra).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-300">Subtotal:</span>
              <span className="font-medium text-slate-900 dark:text-white">${(5000 + 100 * formData.precios.manoDeObra).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-300">Margen ({formData.precios.margen}%):</span>
              <span className="font-medium text-slate-900 dark:text-white">
                ${Math.round((5000 + 100 * formData.precios.manoDeObra) * formData.precios.margen / 100).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-300">IVA ({formData.precios.iva}%):</span>
              <span className="font-medium text-slate-900 dark:text-white">
                ${Math.round((5000 + 100 * formData.precios.manoDeObra) * (1 + formData.precios.margen/100) * formData.precios.iva / 100).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-600">
              <span className="font-semibold text-slate-900 dark:text-white">Total:</span>
              <span className="font-bold text-primary-600 dark:text-primary-400">
                ${Math.round((5000 + 100 * formData.precios.manoDeObra) * (1 + formData.precios.margen/100) * (1 + formData.precios.iva/100)).toLocaleString()}
              </span>
            </div>
          </div>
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
            <h3 className="font-semibold text-slate-900 dark:text-white">TechoScan Pro v1.0</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Sistema de escaneo y presupuesto para impermeabilización de techos.
              Demo para portafolio con datos almacenados en LocalStorage.
            </p>
            <div className="flex gap-4 mt-3 text-sm">
              <span className="text-slate-500 dark:text-slate-400">
                React + Vite + Tailwind
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                Three.js + Leaflet
              </span>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default Configuracion;
