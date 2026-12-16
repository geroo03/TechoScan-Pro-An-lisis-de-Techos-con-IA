// Cálculos del presupuesto de AquaTech: funciones puras, sin datos inventados.
// Fuente de los sistemas y garantías: docs/aquatech/01-contexto-negocio.md.

/**
 * Sistemas que hace AquaTech, con su garantía escrita (años; min = max cuando es un valor fijo).
 * precioInicial: pesos por m² de mano de obra para techos vírgenes (precios publicados el 27/11/2026
 * en aquatechsolutions.com.ar). Es solo el valor con el que arranca Configuración: Martín lo edita.
 * null = sin precio: la app no calcula un total hasta que se cargue.
 */
export const SISTEMAS = [
  { id: 'pintura', nombre: 'Pintura', garantia: { min: 2, max: 2 }, precioInicial: 10000, color: '#64748b' },
  { id: 'pintura_geotextil', nombre: 'Pintura y geotextil', garantia: null, precioInicial: 15000, color: '#0f766e' },
  { id: 'membrana_aluminio', nombre: 'Membrana asfáltica con aluminio', garantia: { min: 5, max: 5 }, precioInicial: 17000, color: '#475569' },
  { id: 'membrana_geotextil', nombre: 'Membrana asfáltica con geotextil y pintura', garantia: { min: 10, max: 10 }, precioInicial: 20000, color: '#1e293b' },
  { id: 'membrana_cementicia', nombre: 'Membrana cementicia flexible', garantia: { min: 15, max: 25 }, precioInicial: null, color: '#7c3aed' },
  { id: 'capa_aisladora', nombre: 'Inyección de capa aisladora (humedad de cimientos)', garantia: { min: 10, max: 15 }, precioInicial: null, color: '#b45309' },
  { id: 'piletas', nombre: 'Impermeabilización cementicia de piletas', garantia: { min: 25, max: 25 }, precioInicial: null, color: '#0369a1' },
];

export const buscarSistema = (id) => SISTEMAS.find((s) => s.id === id) || null;

/** "2 años", "15 a 25 años" o "Según el sistema" si no hay garantía cargada */
export const textoGarantia = (garantia) => {
  if (!garantia) return 'Según el sistema';
  return garantia.min === garantia.max ? `${garantia.min} años` : `${garantia.min} a ${garantia.max} años`;
};

/** Precios iniciales para Configuración: { [idSistema]: número | null } */
export const preciosIniciales = () => Object.fromEntries(SISTEMAS.map((s) => [s.id, s.precioInicial]));

/** Precio por m² cargado en Configuración (null si falta o no es un número positivo) */
export const precioDe = (config, id) => {
  const valor = config?.precios?.sistemas?.[id];
  return typeof valor === 'number' && Number.isFinite(valor) && valor > 0 ? valor : null;
};

// Tipos de techo y estado: solo descriptivos, no cambian el precio (no hay factores confirmados).
export const TIPOS_TECHO = [
  { id: 'losa', nombre: 'Losa de hormigón', icono: 'LH' },
  { id: 'chapa', nombre: 'Chapa', icono: 'CH' },
  { id: 'teja', nombre: 'Teja', icono: 'TJ' },
  { id: 'fibrocemento', nombre: 'Fibrocemento', icono: 'FC' },
  { id: 'madera', nombre: 'Madera', icono: 'MD' },
  { id: 'membrana_existente', nombre: 'Con membrana existente', icono: 'ME' }
];

export const CONDICIONES_TECHO = [
  { id: 'excelente', nombre: 'Muy bueno', descripcion: 'Sin daños visibles', color: '#10b981' },
  { id: 'bueno', nombre: 'Bueno', descripcion: 'Desgaste mínimo', color: '#22c55e' },
  { id: 'regular', nombre: 'Regular', descripcion: 'Desgaste moderado', color: '#f59e0b' },
  { id: 'malo', nombre: 'Malo', descripcion: 'Daños visibles', color: '#f97316' },
  { id: 'critico', nombre: 'Crítico', descripcion: 'Necesita reparación urgente', color: '#ef4444' }
];

/**
 * Presupuesto de mano de obra: precio por m² de cada sistema × superficie.
 * - Sin factores de dificultad ni margen de ganancia: el precio por m² ya es el de Martín.
 * - Materiales: no se calculan (no hay rendimientos confirmados); se cargan aparte.
 * - IVA: solo si en Configuración hay un porcentaje cargado (depende de la condición fiscal).
 * - Si falta el precio de algún sistema, `faltantes` los nombra y los totales quedan en null.
 */
export const calcularPresupuesto = ({ superficie, trabajosSeleccionados = [], config }) => {
  const m2 = Number(superficie) > 0 ? Number(superficie) : 0;
  const detalleTrabajos = trabajosSeleccionados
    .map((id) => {
      const sistema = buscarSistema(id);
      if (!sistema) return null;
      const precioM2 = precioDe(config, id);
      return {
        id: sistema.id,
        nombre: sistema.nombre,
        color: sistema.color,
        garantia: sistema.garantia,
        precioM2,
        costoFinal: precioM2 === null ? null : Math.round(precioM2 * m2),
      };
    })
    .filter(Boolean);

  const faltantes = detalleTrabajos.filter((t) => t.precioM2 === null).map((t) => t.nombre);
  const completo = detalleTrabajos.length > 0 && faltantes.length === 0 && m2 > 0;
  const manoDeObra = completo ? detalleTrabajos.reduce((acc, t) => acc + t.costoFinal, 0) : null;

  const pctIva = Number(config?.fiscal?.ivaPorcentaje);
  const aplicaIva = Number.isFinite(pctIva) && pctIva > 0;
  const montoIva = completo && aplicaIva ? Math.round((manoDeObra * pctIva) / 100) : 0;

  return {
    superficie: m2,
    detalleTrabajos,
    faltantes,
    completo,
    manoDeObra,
    iva: aplicaIva ? { porcentaje: pctIva, monto: completo ? montoIva : null } : null,
    total: completo ? manoDeObra + montoIva : null,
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
