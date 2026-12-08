// Servicio de almacenamiento en LocalStorage
import { preciosIniciales } from './calculations';
import { BABETA_POR_DEFECTO, MARGEN_POR_DEFECTO } from './medicion';
import { armarCSV } from './csv';
import { ESTADO_INICIAL, aceptadosDelMes, cambioDeEstado, migrarEstado, nombreEstado } from './estados';
import { VALIDEZ_POR_DEFECTO, siguienteNumero } from './presupuestoPapel';

const STORAGE_KEYS = {
  PROYECTOS: 'techoscan_proyectos',
  CONFIGURACION: 'techoscan_config',
  DARK_MODE: 'techoscan_darkMode'
};

/** Error de guardado (casi siempre: el almacenamiento del navegador se llenó). */
export const MENSAJE_GUARDADO =
  'No se pudo guardar: el almacenamiento del navegador está lleno o bloqueado. Exportá un respaldo y borrá proyectos viejos o fotos.';
const guardarOFallar = (ok) => {
  if (!ok) throw new Error(MENSAJE_GUARDADO);
};

/**
 * Pone al día proyectos guardados con versiones anteriores: estados nuevos (borrador, enviado,
 * aceptado, rechazado) y número correlativo, asignado por fecha de creación a los que no tienen.
 */
export const migrarProyectos = (proyectos = []) => {
  const conEstado = proyectos.map((p) => (p.estado === migrarEstado(p.estado) ? p : { ...p, estado: migrarEstado(p.estado) }));
  const sinNumero = conEstado
    .filter((p) => !Number.isInteger(p.numero))
    .sort((a, b) => String(a.fechaCreacion || '').localeCompare(String(b.fechaCreacion || '')));
  if (sinNumero.length === 0) return conEstado;
  let siguiente = siguienteNumero(conEstado);
  const numeros = new Map(sinNumero.map((p) => [p, siguiente++]));
  return conEstado.map((p) => (numeros.has(p) ? { ...p, numero: numeros.get(p) } : p));
};

// Proyectos/Escaneos
export const getProyectos = () => {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.PROYECTOS);
    return data ? migrarProyectos(JSON.parse(data)) : [];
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
  const ahora = new Date();
  const nuevoProyecto = {
    ...proyecto,
    id: ahora.getTime().toString(),
    numero: siguienteNumero(proyectos),
    fechaCreacion: ahora.toISOString(),
    ...cambioDeEstado(null, ESTADO_INICIAL, ahora)
  };
  proyectos.unshift(nuevoProyecto);
  guardarOFallar(saveProyectos(proyectos));
  return nuevoProyecto;
};

export const updateProyecto = (id, datos) => {
  const proyectos = getProyectos();
  const index = proyectos.findIndex(p => p.id === id);
  if (index !== -1) {
    proyectos[index] = { ...proyectos[index], ...datos, fechaActualizacion: new Date().toISOString() };
    guardarOFallar(saveProyectos(proyectos));
    return proyectos[index];
  }
  return null;
};

export const deleteProyecto = (id) => {
  const proyectos = getProyectos();
  const filtrados = proyectos.filter(p => p.id !== id);
  guardarOFallar(saveProyectos(filtrados));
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
  // Medidor (docs/aquatech/03-especificacion-medidor.md): margen a favor y babeta con que arranca cada sector
  medicion: {
    margen: MARGEN_POR_DEFECTO,
    altoBabetaM: BABETA_POR_DEFECTO
  },
  // Presupuesto en papel (docs/aquatech/04-presupuesto-y-contrato.md). La tolerancia la define Martín:
  // sin valor, la leyenda del croquis la deja en blanco.
  presupuesto: {
    validezDias: VALIDEZ_POR_DEFECTO,
    toleranciaPct: null,
    formaPagoHabitual: ''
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
  const porEstado = (estado) => proyectos.filter(p => p.estado === estado).length;
  
  const superficieTotal = proyectos.reduce((acc, p) => acc + (p.superficie || 0), 0);
  const presupuestoTotal = proyectos.reduce((acc, p) => acc + (p.presupuesto?.total || 0), 0);
  
  return {
    totalProyectos,
    borradores: porEstado('borrador'),
    enviados: porEstado('enviado'),
    aceptados: porEstado('aceptado'),
    rechazados: porEstado('rechazado'),
    aceptadosDelMes: aceptadosDelMes(proyectos).length,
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
    'N°',
    'Cliente',
    'Dirección',
    'Tipo de Techo',
    'Superficie (m²)',
    'Estado',
    'Sistemas',
    'Total (ARS)',
    'Fecha Creación'
  ];
  
  const rows = proyectos.map(p => [
    p.numero ?? '',
    p.cliente?.nombre || '',
    p.ubicacion?.direccion || '',
    p.techo?.tipo || '',
    p.superficie || 0,
    nombreEstado(p.estado),
    (p.presupuesto?.detalleTrabajos || []).map(t => t.nombre).join('; '),
    p.presupuesto?.total ?? '',
    p.fechaCreacion ? new Date(p.fechaCreacion).toLocaleDateString('es-AR') : ''
  ]);
  
  return armarCSV([headers, ...rows]);
};

// Respaldo completo (proyectos + configuración) para guardar fuera del navegador o pasar a otro equipo
const APP_RESPALDO = 'aquatech-medidor';

export const armarRespaldo = (proyectos, configuracion) =>
  JSON.stringify({ app: APP_RESPALDO, version: 1, fecha: new Date().toISOString(), proyectos, configuracion }, null, 2);

/**
 * Lee un respaldo y lo combina con lo que ya hay: los proyectos del archivo pisan a los que tienen
 * el mismo id y el resto se conserva. Tira un error con un mensaje claro si el archivo no sirve.
 */
export const leerRespaldo = (texto, proyectosActuales = []) => {
  let datos;
  try {
    datos = JSON.parse(texto);
  } catch {
    throw new Error('El archivo no es un respaldo válido (no es JSON).');
  }
  if (datos?.app !== APP_RESPALDO || !Array.isArray(datos.proyectos)) {
    throw new Error('El archivo no es un respaldo de esta app.');
  }
  const importados = datos.proyectos.filter((p) => p && typeof p.id === 'string');
  const ids = new Set(importados.map((p) => p.id));
  return {
    proyectos: [...importados, ...proyectosActuales.filter((p) => !ids.has(p.id))],
    configuracion: datos.configuracion ? combinarConfiguracion(datos.configuracion) : null,
    cantidad: importados.length,
  };
};
