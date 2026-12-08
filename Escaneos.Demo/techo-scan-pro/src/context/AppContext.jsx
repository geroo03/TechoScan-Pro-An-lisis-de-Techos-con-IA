import React, { createContext, useContext, useState, useEffect } from 'react';
import * as storage from '../services/storage';

const AppContext = createContext();

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp debe usarse dentro de AppProvider');
  }
  return context;
};

export const AppProvider = ({ children }) => {
  const [proyectos, setProyectos] = useState([]);
  const [configuracion, setConfiguracion] = useState(null);
  const [darkMode, setDarkMode] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [proyectoActual, setProyectoActual] = useState(null);
  const [loading, setLoading] = useState(true);

  // Cargar datos iniciales
  useEffect(() => {
    const cargarDatos = async () => {
      try {
        const proyectosData = storage.getProyectos();
        const configData = storage.getConfiguracion();
        const darkModeData = storage.getDarkMode();
        
        setProyectos(proyectosData);
        setConfiguracion(configData);
        setDarkMode(darkModeData);
      } catch (error) {
        console.error('Error cargando datos:', error);
        showToast('Error al cargar datos', 'error');
      } finally {
        setLoading(false);
      }
    };
    
    cargarDatos();
  }, []);

  // Manejar dark mode
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    storage.saveDarkMode(darkMode);
  }, [darkMode]);

  // Toast notifications
  const showToast = (mensaje, tipo = 'info', duracion = 4000) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`; // dos avisos en el mismo ms no comparten id
    const nuevoToast = { id, mensaje, tipo };
    setToasts(prev => [...prev, nuevoToast]);
    
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, duracion);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // CRUD Proyectos
  // Si el navegador no puede guardar, se avisa y no se pierde lo que está en pantalla
  const agregarProyecto = (proyecto) => {
    try {
      const nuevo = storage.addProyecto(proyecto);
      setProyectos(prev => [nuevo, ...prev]);
      showToast('Proyecto guardado', 'success');
      return nuevo;
    } catch (error) {
      showToast(error.message, 'error', 10000);
      return null;
    }
  };

  // silencioso: guarda sin el aviso de "Proyecto actualizado" (autoguardado mientras se escribe)
  const actualizarProyecto = (id, datos, { silencioso = false } = {}) => {
    let actualizado;
    try {
      actualizado = storage.updateProyecto(id, datos);
    } catch (error) {
      showToast(error.message, 'error', 10000);
      return null;
    }
    if (actualizado) {
      setProyectos(prev => prev.map(p => p.id === id ? actualizado : p));
      if (!silencioso) showToast('Proyecto actualizado', 'success');
      return actualizado;
    }
    showToast('Error al actualizar proyecto', 'error');
    return null;
  };

  const eliminarProyecto = (id) => {
    try {
      storage.deleteProyecto(id);
    } catch (error) {
      showToast(error.message, 'error', 10000);
      return;
    }
    setProyectos(prev => prev.filter(p => p.id !== id));
    showToast('Proyecto eliminado', 'info');
  };

  const obtenerProyecto = (id) => {
    return storage.getProyectoById(id);
  };

  // Configuración
  const actualizarConfiguracion = (nuevaConfig) => {
    if (!storage.saveConfiguracion(nuevaConfig)) {
      showToast(storage.MENSAJE_GUARDADO, 'error', 10000);
      return false;
    }
    setConfiguracion(nuevaConfig);
    showToast('Configuración guardada', 'success');
    return true;
  };

  // Estadísticas
  const obtenerEstadisticas = () => {
    return storage.getEstadisticas();
  };

  // Exportar CSV
  const exportarCSV = () => {
    const csv = storage.exportProyectosCSV();
    if (csv) {
      // BOM: para que Excel lea bien las tildes
      const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `presupuestos_aquatech_${new Date().toISOString().split('T')[0]}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      showToast('Archivo CSV exportado', 'success');
    } else {
      showToast('No hay proyectos para exportar', 'warning');
    }
  };

  // Respaldo en JSON
  const exportarRespaldo = () => {
    const blob = new Blob([storage.armarRespaldo(storage.getProyectos(), configuracion)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `respaldo_aquatech_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Respaldo descargado', 'success');
  };

  const importarRespaldo = async (archivo) => {
    try {
      const { proyectos: lista, configuracion: config, cantidad } = storage.leerRespaldo(await archivo.text(), storage.getProyectos());
      if (!storage.saveProyectos(lista)) throw new Error(storage.MENSAJE_GUARDADO);
      setProyectos(lista);
      if (config && storage.saveConfiguracion(config)) setConfiguracion(config);
      showToast(`Respaldo importado: ${cantidad} ${cantidad === 1 ? 'proyecto' : 'proyectos'}`, 'success');
    } catch (error) {
      showToast(error.message, 'error', 10000);
    }
  };

  const value = {
    // Estado
    proyectos,
    configuracion,
    darkMode,
    toasts,
    proyectoActual,
    loading,
    
    // Setters
    setDarkMode,
    setProyectoActual,
    
    // Acciones
    agregarProyecto,
    actualizarProyecto,
    eliminarProyecto,
    obtenerProyecto,
    actualizarConfiguracion,
    obtenerEstadisticas,
    exportarCSV,
    exportarRespaldo,
    importarRespaldo,
    showToast,
    removeToast
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
};

export default AppContext;
