// Pasar la medición al panel de presupuestos de AquaTech (aquatechsolutions.com.ar/presupuestos/).
// Viaja en el link, después del "#": no pasa por ningún servidor. El panel arma un presupuesto
// nuevo (borrador) que Martín revisa. Formato: { app: 'techoscan', v: 1, ... } (ver medicion.ts del panel).

export const URL_PANEL = 'https://aquatechsolutions.com.ar/presupuestos/';

const limpio = (v) => String(v ?? '').replace(/\s+/g, ' ').trim();
const formatoPesos = (n) => `$${Math.round(n).toLocaleString('es-AR')}`;

/** Datos que entiende el panel, a partir del modelo de armarPresupuesto (sirve aunque falten precios). */
export const medicionParaPanel = (modelo) => {
  const lineas = [
    ...(modelo?.filasManoDeObra || []).map((f) => ({
      tipo: 'mano',
      descripcion: limpio(f.sistema || f.detalle),
      detalle: limpio(f.sector),
      cantidad: f.cantidad ?? null,
      unidad: f.unidad || 'm²',
      precio: f.precioUnitario ?? null,
    })),
    ...(modelo?.materiales || []).filter((m) => limpio(m.detalle)).map((m) => ({
      tipo: 'material',
      descripcion: limpio(m.detalle),
      cantidad: m.cantidad ?? null,
      unidad: 'u',
      precio: m.precioUnitario ?? null,
    })),
  ];

  const notas = [];
  if (modelo?.clientePlan) {
    const desc = modelo.descuento ? ` (${formatoPesos(modelo.descuento)} en el medidor)` : '';
    notas.push(`Cliente del Plan de Mantenimiento${modelo.vivienda ? `, vivienda ${modelo.vivienda}` : ''}: aplicar el descuento del plan en la mano de obra${desc}.`);
  }
  if (modelo?.plazo) notas.push(`Plazo: ${limpio(modelo.plazo)}.`);
  if (modelo?.formaPago) notas.push(`Forma de pago: ${limpio(modelo.formaPago)}.`);
  if (modelo?.inicioEstimado) notas.push(`Inicio estimado: ${modelo.inicioEstimado.split('-').reverse().join('/')}.`);

  return {
    app: 'techoscan',
    v: 1,
    cliente: {
      nombre: limpio(modelo?.cliente?.nombre),
      telefono: limpio(modelo?.cliente?.telefono),
      direccion: limpio(modelo?.direccion),
    },
    trabajo: (modelo?.trabajoARealizar || []).map(limpio).filter(Boolean),
    lineas,
    garantia: limpio(modelo?.garantia),
    notas: notas.join(' '),
  };
};

/** JSON → base64url (UTF-8: tildes, ñ y "m²" llegan bien). */
export const codificar = (datos) => {
  const bytes = new TextEncoder().encode(JSON.stringify(datos));
  let binario = '';
  bytes.forEach((b) => { binario += String.fromCharCode(b); });
  return btoa(binario).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

/** Link al panel con la medición. */
export const enlacePanel = (modelo, base = URL_PANEL) => `${base}#medicion=${codificar(medicionParaPanel(modelo))}`;

/** Hay algo para pasar: al menos un sector con m² o un material. */
export const hayAlgoParaPanel = (modelo) => medicionParaPanel(modelo).lineas.length > 0;
