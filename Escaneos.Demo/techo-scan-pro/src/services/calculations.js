// Servicio de cálculos para presupuestos de impermeabilización

// Catálogo de trabajos disponibles
export const CATALOGO_TRABAJOS = [
  {
    id: 'impermeabilizacion_acrilica',
    nombre: 'Impermeabilización Acrílica',
    descripcion: 'Aplicación de impermeabilizante acrílico de alta calidad',
    precioM2: 85,
    rendimiento: 4, // litros por m²
    duracion: 5, // años de garantía
    color: '#3b82f6'
  },
  {
    id: 'impermeabilizacion_asfaltica',
    nombre: 'Impermeabilización Asfáltica',
    descripcion: 'Sistema asfáltico de alta resistencia',
    precioM2: 120,
    rendimiento: 5,
    duracion: 8,
    color: '#1e3a8a'
  },
  {
    id: 'membrana_pvc',
    nombre: 'Membrana de PVC',
    descripcion: 'Instalación de membrana sintética de PVC',
    precioM2: 180,
    rendimiento: 1.1, // metros lineales por m²
    duracion: 15,
    color: '#7c3aed'
  },
  {
    id: 'membrana_tpo',
    nombre: 'Membrana TPO',
    descripcion: 'Membrana termoplástica de poliolefina',
    precioM2: 200,
    rendimiento: 1.1,
    duracion: 20,
    color: '#6366f1'
  },
  {
    id: 'sellado_grietas',
    nombre: 'Sellado de Grietas',
    descripcion: 'Reparación y sellado de grietas existentes',
    precioM2: 45,
    rendimiento: 0.5, // kg de sellador por m²
    duracion: 3,
    color: '#f59e0b'
  },
  {
    id: 'pintura_reflectiva',
    nombre: 'Pintura Reflectiva',
    descripcion: 'Pintura térmica reflectiva para reducir temperatura',
    precioM2: 55,
    rendimiento: 0.3, // litros por m²
    duracion: 4,
    color: '#10b981'
  },
  {
    id: 'malla_refuerzo',
    nombre: 'Malla de Refuerzo',
    descripcion: 'Instalación de malla de fibra de vidrio',
    precioM2: 35,
    rendimiento: 1.1, // m² de malla por m²
    duracion: 10,
    color: '#64748b'
  },
  {
    id: 'poliuretano_proyectado',
    nombre: 'Poliuretano Proyectado',
    descripcion: 'Espuma de poliuretano proyectada in situ',
    precioM2: 250,
    rendimiento: 3, // kg por m²
    duracion: 25,
    color: '#ec4899'
  },
  {
    id: 'limpieza_preparacion',
    nombre: 'Limpieza y Preparación',
    descripcion: 'Limpieza profunda y preparación de superficie',
    precioM2: 25,
    rendimiento: null,
    duracion: null,
    color: '#94a3b8'
  },
  {
    id: 'reparacion_estructural',
    nombre: 'Reparación Estructural',
    descripcion: 'Reparación de daños estructurales menores',
    precioM2: 150,
    rendimiento: null,
    duracion: 10,
    color: '#ef4444'
  },
  {
    id: 'drenaje_instalacion',
    nombre: 'Sistema de Drenaje',
    descripcion: 'Instalación de sistema de drenaje pluvial',
    precioM2: 95,
    rendimiento: null,
    duracion: 15,
    color: '#0ea5e9'
  },
  {
    id: 'aislamiento_termico',
    nombre: 'Aislamiento Térmico',
    descripcion: 'Instalación de aislante térmico',
    precioM2: 110,
    rendimiento: 1, // m² de aislante por m²
    duracion: 20,
    color: '#f97316'
  }
];

// Tipos de techo
export const TIPOS_TECHO = [
  { id: 'losa', nombre: 'Losa de Concreto', icono: 'LC', factorDificultad: 1.0 },
  { id: 'chapa', nombre: 'Chapa Metálica', icono: 'CM', factorDificultad: 1.2 },
  { id: 'teja', nombre: 'Teja (Barro/Cemento)', icono: 'TJ', factorDificultad: 1.5 },
  { id: 'fibrocemento', nombre: 'Fibrocemento', icono: 'FC', factorDificultad: 1.3 },
  { id: 'madera', nombre: 'Madera', icono: 'MD', factorDificultad: 1.4 },
  { id: 'membrana_existente', nombre: 'Membrana Existente', icono: 'ME', factorDificultad: 1.1 }
];

// Condiciones del techo
export const CONDICIONES_TECHO = [
  { id: 'excelente', nombre: 'Excelente', descripcion: 'Sin daños visibles', factor: 0.9, color: '#10b981' },
  { id: 'bueno', nombre: 'Bueno', descripcion: 'Mínimo desgaste', factor: 1.0, color: '#22c55e' },
  { id: 'regular', nombre: 'Regular', descripcion: 'Desgaste moderado', factor: 1.15, color: '#f59e0b' },
  { id: 'malo', nombre: 'Malo', descripcion: 'Daños visibles', factor: 1.3, color: '#f97316' },
  { id: 'critico', nombre: 'Crítico', descripcion: 'Requiere reparación urgente', factor: 1.5, color: '#ef4444' }
];

// Calcular presupuesto
export const calcularPresupuesto = (datos) => {
  const { superficie, tipoTecho, condicion, trabajosSeleccionados, config } = datos;
  
  const tipoInfo = TIPOS_TECHO.find(t => t.id === tipoTecho) || TIPOS_TECHO[0];
  const condicionInfo = CONDICIONES_TECHO.find(c => c.id === condicion) || CONDICIONES_TECHO[1];
  
  const precioManoObra = config?.precios?.manoDeObra || 150;
  const margen = config?.precios?.margen || 20;
  const iva = config?.precios?.iva || 16;
  
  // Calcular cada trabajo
  const detalleTrabajos = trabajosSeleccionados.map(trabajoId => {
    const trabajo = CATALOGO_TRABAJOS.find(t => t.id === trabajoId);
    if (!trabajo) return null;
    
    const costoBase = trabajo.precioM2 * superficie;
    const costoConDificultad = costoBase * tipoInfo.factorDificultad;
    const costoConCondicion = costoConDificultad * condicionInfo.factor;
    
    // Cálculo de materiales (simulado)
    const cantidadMaterial = trabajo.rendimiento 
      ? Math.ceil(superficie * trabajo.rendimiento * 1.1) // 10% extra
      : null;
    
    return {
      ...trabajo,
      costoBase,
      costoFinal: Math.round(costoConCondicion),
      cantidadMaterial,
      tiempoEstimado: Math.ceil(superficie / 50) // días estimados
    };
  }).filter(Boolean);
  
  // Totales
  const subtotalTrabajos = detalleTrabajos.reduce((acc, t) => acc + t.costoFinal, 0);
  const costoManoObra = Math.round(superficie * precioManoObra * tipoInfo.factorDificultad);
  const subtotal = subtotalTrabajos + costoManoObra;
  const montoMargen = Math.round(subtotal * (margen / 100));
  const subtotalConMargen = subtotal + montoMargen;
  const montoIva = Math.round(subtotalConMargen * (iva / 100));
  const total = subtotalConMargen + montoIva;
  
  // Tiempo total estimado
  const diasEstimados = Math.max(
    1,
    Math.ceil(superficie / 30) + (condicionInfo.factor > 1.2 ? 2 : 0)
  );
  
  return {
    detalleTrabajos,
    subtotalTrabajos,
    costoManoObra,
    subtotal,
    margen: { porcentaje: margen, monto: montoMargen },
    iva: { porcentaje: iva, monto: montoIva },
    total,
    diasEstimados,
    factorDificultad: tipoInfo.factorDificultad,
    factorCondicion: condicionInfo.factor,
    garantiaMaxima: Math.max(...detalleTrabajos.map(t => t.duracion || 0))
  };
};

// Pesos argentinos, sin centavos: "$ 1.360.000". Sin valor → "—".
const pesos = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0, maximumFractionDigits: 0 });
export const formatearMoneda = (valor) => (valor === null || valor === undefined || Number.isNaN(valor) ? '—' : pesos.format(valor));

// Superficie con hasta 2 decimales: "134,47 m²"
const metros = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });
export const formatearSuperficie = (m2) => `${metros.format(m2 || 0)} m²`;

// Fecha corta argentina: "03/12/2026"
export const formatearFecha = (fecha) => (fecha ? new Date(fecha).toLocaleDateString('es-AR') : '');
