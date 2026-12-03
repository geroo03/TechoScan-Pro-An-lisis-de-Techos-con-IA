// Servicio de almacenamiento en LocalStorage
import { preciosIniciales } from './calculations';

const STORAGE_KEYS = {
  PROYECTOS: 'techoscan_proyectos',
  CONFIGURACION: 'techoscan_config',
  DARK_MODE: 'techoscan_darkMode'
};

// Proyectos/Escaneos
export const getProyectos = () => {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.PROYECTOS);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Error al leer proyectos:', error);
    return [];
  }
};

export const saveProyectos = (proyectos) => {
  try {
    localStorage.setItem(STORAGE_KEYS.PROYECTOS, JSON.stringify(proyectos));
    return true;
  } catch (error) {
    console.error('Error al guardar proyectos:', error);
    return false;
  }
};

export const addProyecto = (proyecto) => {
  const proyectos = getProyectos();
  const nuevoProyecto = {
    ...proyecto,
    id: Date.now().toString(),
    fechaCreacion: new Date().toISOString(),
    estado: 'pendiente'
  };
  proyectos.unshift(nuevoProyecto);
  saveProyectos(proyectos);
  return nuevoProyecto;
};

export const updateProyecto = (id, datos) => {
  const proyectos = getProyectos();
  const index = proyectos.findIndex(p => p.id === id);
  if (index !== -1) {
    proyectos[index] = { ...proyectos[index], ...datos, fechaActualizacion: new Date().toISOString() };
    saveProyectos(proyectos);
    return proyectos[index];
  }
  return null;
};

export const deleteProyecto = (id) => {
  const proyectos = getProyectos();
  const filtrados = proyectos.filter(p => p.id !== id);
  saveProyectos(filtrados);
  return true;
};

export const getProyectoById = (id) => {
  const proyectos = getProyectos();
  return proyectos.find(p => p.id === id) || null;
};

// Configuración
export const configuracionPorDefecto = () => ({
  // Datos reales de AquaTech (docs/aquatech/01-contexto-negocio.md). La dirección no se muestra.
  empresa: {
    nombre: 'AquaTech Solutions',
    responsable: 'Martín Emiliano Nieto',
    direccion: '',
    telefono: '351 613-4658',
    email: 'aquatech.cba@gmail.com',
    web: 'aquatechsolutions.com.ar',
    instagram: '@aqua.tech.solutions',
    logo: '/logo-negro.png'
  },
  // Lo define el contador: sin valores por defecto. Sin porcentaje, no se suma IVA.
  fiscal: {
    condicion: '',
    ivaPorcentaje: null
  },
  precios: {
    sistemas: preciosIniciales() // pesos por m², editables; null = sin precio
  },
  notificaciones: {
    email: true,
    push: false
  }
});

/** Lo guardado pisa los valores por defecto, sección por sección (así los campos nuevos aparecen). */
export const combinarConfiguracion = (guardada) => {
  const base = configuracionPorDefecto();
  if (!guardada || typeof guardada !== 'object') return base;
  const resultado = { ...base };
  for (const seccion of Object.keys(base)) {
    resultado[seccion] = { ...base[seccion], ...(guardada[seccion] || {}) };
  }
  resultado.precios.sistemas = { ...base.precios.sistemas, ...(guardada.precios?.sistemas || {}) };
  // Datos de ejemplo de la demo anterior: se reemplazan por los de AquaTech
  if (guardada.empresa?.nombre === 'TechoScan Pro') resultado.empresa = base.empresa;
  // Restos de la versión anterior que ya no se usan (mano de obra aparte, margen de ganancia, IVA 16%)
  delete resultado.precios.manoDeObra;
  delete resultado.precios.margen;
  delete resultado.precios.iva;
  return resultado;
};

export const getConfiguracion = () => {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.CONFIGURACION);
    return combinarConfiguracion(data ? JSON.parse(data) : null);
  } catch (error) {
    console.error('Error al leer configuración:', error);
    return configuracionPorDefecto();
  }
};

export const saveConfiguracion = (config) => {
  try {
    localStorage.setItem(STORAGE_KEYS.CONFIGURACION, JSON.stringify(config));
    return true;
  } catch (error) {
    console.error('Error al guardar configuración:', error);
    return false;
  }
};

// Dark Mode
export const getDarkMode = () => {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.DARK_MODE);
    return data === 'true';
  } catch (error) {
    return false;
  }
};

export const saveDarkMode = (isDark) => {
  try {
    localStorage.setItem(STORAGE_KEYS.DARK_MODE, String(isDark));
    return true;
  } catch (error) {
    return false;
  }
};

// Estadísticas rápidas
export const getEstadisticas = () => {
  const proyectos = getProyectos();
  
  const totalProyectos = proyectos.length;
  const proyectosPendientes = proyectos.filter(p => p.estado === 'pendiente').length;
  const proyectosCompletados = proyectos.filter(p => p.estado === 'completado').length;
  const proyectosEnProceso = proyectos.filter(p => p.estado === 'en_proceso').length;
  
  const superficieTotal = proyectos.reduce((acc, p) => acc + (p.superficie || 0), 0);
  const presupuestoTotal = proyectos.reduce((acc, p) => acc + (p.presupuesto?.total || 0), 0);
  
  return {
    totalProyectos,
    proyectosPendientes,
    proyectosCompletados,
    proyectosEnProceso,
    superficieTotal,
    presupuestoTotal
  };
};

// Exportar todo como CSV
export const exportProyectosCSV = () => {
  const proyectos = getProyectos();
  
  if (proyectos.length === 0) {
    return null;
  }
  
  const headers = [
    'ID',
    'Cliente',
    'Dirección',
    'Tipo de Techo',
    'Superficie (m²)',
    'Estado',
    'Trabajos',
    'Presupuesto Total',
    'Fecha Creación'
  ];
  
  const rows = proyectos.map(p => [
    p.id,
    p.cliente?.nombre || '',
    p.ubicacion?.direccion || '',
    p.techo?.tipo || '',
    p.superficie || 0,
    p.estado,
    (p.trabajos || []).map(t => t.nombre).join('; '),
    p.presupuesto?.total || 0,
    p.fechaCreacion ? new Date(p.fechaCreacion).toLocaleDateString('es-AR') : ''
  ]);
  
  const csvContent = [headers, ...rows]
    .map(row => row.map(cell => `"${cell}"`).join(','))
    .join('\n');
  
  return csvContent;
};
