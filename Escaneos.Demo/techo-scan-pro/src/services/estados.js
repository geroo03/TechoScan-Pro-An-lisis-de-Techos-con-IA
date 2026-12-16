// Estados del presupuesto (Etapa 3, docs/aquatech/04-presupuesto-y-contrato.md). Funciones puras.

export const ESTADOS = [
  { id: 'borrador', nombre: 'Borrador' },
  { id: 'enviado', nombre: 'Enviado' },
  { id: 'aceptado', nombre: 'Aceptado' },
  { id: 'rechazado', nombre: 'Rechazado' },
];

export const ESTADO_INICIAL = 'borrador';

const IDS = new Set(ESTADOS.map((e) => e.id));

// Estados de la versión anterior (pendiente, en proceso, completado) → estados del presupuesto.
// Un trabajo en proceso o completado es un presupuesto que el cliente aceptó.
const ANTERIORES = { pendiente: 'borrador', en_proceso: 'aceptado', completado: 'aceptado', cancelado: 'rechazado' };

export const nombreEstado = (id) => ESTADOS.find((e) => e.id === id)?.nombre || 'Borrador';

/** Estado válido a partir de lo guardado (incluye los de la versión anterior). */
export const migrarEstado = (estado) => (IDS.has(estado) ? estado : ANTERIORES[estado] || ESTADO_INICIAL);

/**
 * Datos a guardar al cambiar de estado: { estado, fechasEstado } con la fecha (ISO) en que se pasó
 * a cada estado. Volver a un estado anterior pisa su fecha. Estado desconocido → null.
 */
export const cambioDeEstado = (proyecto, estado, fecha = new Date()) => {
  if (!IDS.has(estado)) return null;
  return {
    estado,
    fechasEstado: { ...(proyecto?.fechasEstado || {}), [estado]: new Date(fecha).toISOString() },
  };
};

/** Fecha (ISO) en que el proyecto pasó a su estado actual, o null si no se registró. */
export const fechaDelEstado = (proyecto) => proyecto?.fechasEstado?.[migrarEstado(proyecto?.estado)] || null;

/**
 * Presupuestos aceptados en el mes de `hoy` (según la fecha de aceptado; si no la tienen, no cuentan).
 */
export const aceptadosDelMes = (proyectos = [], hoy = new Date()) => {
  const ref = new Date(hoy);
  return proyectos.filter((p) => {
    if (migrarEstado(p?.estado) !== 'aceptado' || !p?.fechasEstado?.aceptado) return false;
    const f = new Date(p.fechasEstado.aceptado);
    return f.getFullYear() === ref.getFullYear() && f.getMonth() === ref.getMonth();
  });
};
