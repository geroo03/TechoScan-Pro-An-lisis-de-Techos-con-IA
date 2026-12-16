// Presupuesto con el formato del modelo en papel (Etapa 3). Funciones puras: la pantalla y el PDF
// usan lo mismo. Especificación: docs/aquatech/04-presupuesto-y-contrato.md.
import { buscarSistema, precioDe, textoGarantia } from './calculations';
import { MARGEN_POR_DEFECTO, m2APresupuestar, redondearParaMostrar, resumenSector } from './medicion';

/** Validez del presupuesto, como en el modelo en papel. */
export const VALIDEZ_POR_DEFECTO = 7;

/** Descuento del Plan de Mantenimiento (Cláusula 12): 50% de la mano de obra. */
export const DESCUENTO_PLAN = 0.5;
export const TEXTO_DESCUENTO_PLAN =
  'Descuento Plan de Mantenimiento 50% (solo impermeabilización y pintura exterior, Cláusula 12)';

/**
 * Sistemas a los que NO se les aplica el descuento del plan: la cláusula habla de impermeabilización
 * y pintura exterior, y la capa aisladora es un tratamiento de humedad de cimientos.
 * Pendiente de confirmar con Martín (docs/aquatech/PENDIENTES.md).
 */
export const SIN_DESCUENTO_PLAN = ['capa_aisladora'];
export const aplicaDescuentoPlan = (idSistema) => !SIN_DESCUENTO_PLAN.includes(idSistema);

// Textos fijos del modelo en papel: no cambiarlos sin el OK de Martín.
export const TEXTO_LEGAL =
  'El trabajo se hace solo con la aprobación por escrito del Cliente (firma abajo, WhatsApp o email). '
  + 'Los materiales pasan a ser del Cliente cuando se pagan. Precios con factura, para la condición fiscal actual del Prestador.';

/** Leyenda del croquis. La tolerancia queda en blanco ("__") hasta que Martín la defina. */
export const leyendaCroquis = (margen, toleranciaPct) => {
  const pctMargen = Math.round((Number.isFinite(margen) ? margen : MARGEN_POR_DEFECTO) * 100);
  const tol = Number.isFinite(toleranciaPct) && toleranciaPct > 0 ? String(toleranciaPct) : '__';
  return `Los m² son estimados con un margen de ${pctMargen}% a favor. El trabajo comprende solo los sectores `
    + `marcados como incluidos. Si la medición final en obra difiere más de ${tol}% se ajusta el precio de común acuerdo.`;
};

/** Datos del presupuesto que se cargan en el detalle del proyecto (los que no salen del medidor). */
export const datosVacios = () => ({
  clientePlan: false,
  vivienda: '',
  materiales: [],
  plazo: '',
  formaPago: '',
  inicioEstimado: '', // AAAA-MM-DD
});

const esNumero = (v) => typeof v === 'number' && Number.isFinite(v);
const numero = (v) => (v === '' || v === null || v === undefined ? NaN : Number(v));

/** Fila de materiales con subtotal (null si falta cantidad o precio). */
export const filaMaterial = (m) => {
  const cantidad = numero(m?.cantidad);
  const precioUnitario = numero(m?.precioUnitario);
  const completa = esNumero(cantidad) && cantidad > 0 && esNumero(precioUnitario) && precioUnitario >= 0;
  return {
    detalle: String(m?.detalle || '').trim(),
    cantidad: esNumero(cantidad) ? cantidad : null,
    precioUnitario: esNumero(precioUnitario) ? precioUnitario : null,
    subtotal: completa ? Math.round(cantidad * precioUnitario) : null,
  };
};

/** Sectores del proyecto. Los proyectos viejos (sin sectores) tienen solo la superficie total. */
const sectoresDe = (proyecto) => {
  if (Array.isArray(proyecto?.sectores) && proyecto.sectores.length > 0) return proyecto.sectores;
  const m2 = Number(proyecto?.superficie);
  return m2 > 0 ? [{ id: 'total', nombre: 'Superficie total', incluido: true, sinMedicion: true, m2 }] : [];
};

const m2DeSector = (sector, margen) => (sector.sinMedicion ? sector.m2 : m2APresupuestar(sector, margen));

/** Sistemas elegidos: los del asistente o, si no están, los del presupuesto guardado. */
const sistemasDe = (proyecto) => {
  const ids = proyecto?.trabajosSeleccionados?.length
    ? proyecto.trabajosSeleccionados
    : (proyecto?.presupuesto?.detalleTrabajos || []).map((t) => t.id);
  return ids.map(buscarSistema).filter(Boolean);
};

/**
 * Presupuesto completo con el formato en papel.
 * - Mano de obra: una fila por sector incluido y sistema; cantidad = m² del sector con margen, redondeados a 0,5.
 * - Descuento del plan: 50% de la mano de obra de los sistemas con descuento, solo si es cliente del plan.
 * - Materiales: los que se cargaron a mano. Una fila sin cantidad o sin precio cuenta como faltante.
 * - IVA: solo si en Configuración hay porcentaje (sobre mano de obra con descuento + materiales).
 * - `faltantes` explica por qué no se puede generar el PDF; con algo faltante los totales son null.
 */
export const armarPresupuesto = (proyecto, config) => {
  const margen = esNumero(proyecto?.margen) ? proyecto.margen : MARGEN_POR_DEFECTO;
  const datos = { ...datosVacios(), ...(proyecto?.datosPresupuesto || {}) };
  const sistemas = sistemasDe(proyecto);
  const sectores = sectoresDe(proyecto);
  const incluidos = sectores
    .map((s, i) => ({ sector: s, n: i + 1, m2: m2DeSector(s, margen) }))
    .filter((x) => x.sector.incluido === true && x.m2 > 0);

  const faltantes = [];
  if (sistemas.length === 0) faltantes.push('Elegir al menos un sistema de impermeabilización.');
  if (incluidos.length === 0) faltantes.push('Ningún sector incluido tiene m² para presupuestar.');
  for (const s of sistemas) {
    if (precioDe(config, s.id) === null) faltantes.push(`Precio por m² de "${s.nombre}" (Configuración → Precios).`);
  }

  const filasManoDeObra = [];
  for (const sistema of sistemas) {
    const precioUnitario = precioDe(config, sistema.id);
    for (const { sector, n, m2 } of incluidos) {
      const nombre = sector.sinMedicion ? sector.nombre : `Sector ${n} - ${sector.nombre || 'Sin nombre'}`;
      filasManoDeObra.push({
        detalle: `${nombre}: ${sistema.nombre}`,
        sector: nombre,
        sistema: sistema.nombre,
        idSistema: sistema.id,
        cantidad: m2,
        unidad: 'm²',
        precioUnitario,
        subtotal: precioUnitario === null ? null : Math.round(precioUnitario * m2),
        conDescuentoPlan: aplicaDescuentoPlan(sistema.id),
      });
    }
  }

  const materiales = (datos.materiales || []).map(filaMaterial).filter((m) => m.detalle || m.cantidad !== null || m.precioUnitario !== null);
  materiales.forEach((m, i) => {
    if (!m.detalle) faltantes.push(`Material ${i + 1}: falta el detalle.`);
    else if (m.subtotal === null) faltantes.push(`Material "${m.detalle}": falta cantidad o precio.`);
  });
  if (datos.clientePlan && !String(datos.vivienda || '').trim()) faltantes.push('Número de vivienda del Cliente del Plan.');

  const completo = faltantes.length === 0;
  const suma = (filas) => filas.reduce((acc, f) => acc + f.subtotal, 0);
  const subtotalManoDeObra = completo ? suma(filasManoDeObra) : null;
  const descuento = completo && datos.clientePlan
    ? Math.round(suma(filasManoDeObra.filter((f) => f.conDescuentoPlan)) * DESCUENTO_PLAN)
    : 0;
  const totalManoDeObra = completo ? subtotalManoDeObra - descuento : null;
  const totalMateriales = completo ? suma(materiales) : null;

  const pctIva = Number(config?.fiscal?.ivaPorcentaje);
  const aplicaIva = Number.isFinite(pctIva) && pctIva > 0;
  const montoIva = completo && aplicaIva ? Math.round(((totalManoDeObra + totalMateriales) * pctIva) / 100) : 0;

  const garantias = sistemas.map((s) => ({ sistema: s.nombre, texto: textoGarantia(s.garantia) }));

  return {
    numero: proyecto?.numero ?? null,
    fecha: proyecto?.fechaCreacion || null,
    validezDias: config?.presupuesto?.validezDias || VALIDEZ_POR_DEFECTO,
    cliente: {
      nombre: proyecto?.cliente?.nombre || '',
      telefono: proyecto?.cliente?.telefono || '',
    },
    direccion: [proyecto?.ubicacion?.direccion, proyecto?.ubicacion?.ciudad].filter(Boolean).join(', '),
    clientePlan: Boolean(datos.clientePlan),
    vivienda: String(datos.vivienda || '').trim(),
    trabajoARealizar: incluidos.map(({ sector, n }) => {
      const nombre = sector.sinMedicion ? sector.nombre : `Sector ${n} - ${sector.nombre || 'Sin nombre'}`;
      return `${nombre}: ${sistemas.map((s) => s.nombre.toLowerCase()).join(' + ') || 'sin sistema'}`;
    }),
    filasManoDeObra,
    subtotalManoDeObra,
    descuento,
    totalManoDeObra,
    materiales,
    totalMateriales,
    iva: aplicaIva ? { porcentaje: pctIva, monto: completo ? montoIva : null } : null,
    total: completo ? totalManoDeObra + totalMateriales + montoIva : null,
    garantia: garantias.length === 1 ? garantias[0].texto : garantias.map((g) => `${g.sistema}: ${g.texto}`).join(' · '),
    plazo: String(datos.plazo || '').trim(),
    formaPago: String(datos.formaPago || config?.presupuesto?.formaPagoHabitual || '').trim(),
    inicioEstimado: datos.inicioEstimado || '',
    faltantes,
    completo,
  };
};

/**
 * Tabla del croquis: todos los sectores (incluidos o no) con sus medidas.
 * m² redondeados a 0,5 solo en la columna "con margen" (la que se cobra).
 */
export const tablaCroquis = (proyecto) => {
  const margen = esNumero(proyecto?.margen) ? proyecto.margen : MARGEN_POR_DEFECTO;
  return (proyecto?.sectores || []).map((s, i) => {
    const r = resumenSector(s, margen);
    return {
      n: i + 1,
      nombre: s.nombre || 'Sin nombre',
      incluido: s.incluido === true,
      dibujado: Boolean(s.poligono),
      planta: r.areaPlanta,
      inclinacion: esNumero(s.inclinacionGrados) ? s.inclinacionGrados : null,
      babeta: r.areaBabeta,
      m2ConMargen: redondearParaMostrar(r.m2ConMargen),
    };
  });
};

/** Número correlativo siguiente: el mayor guardado + 1 (arranca en 1). */
export const siguienteNumero = (proyectos = []) =>
  proyectos.reduce((max, p) => (Number.isInteger(p?.numero) && p.numero > max ? p.numero : max), 0) + 1;

/** "N° 0012" */
export const textoNumero = (n) => (Number.isInteger(n) ? String(n).padStart(4, '0') : '');
