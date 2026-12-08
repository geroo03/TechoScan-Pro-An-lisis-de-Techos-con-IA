// Borrador del presupuesto que se está cargando (Etapa 4). Si Android cierra la app en medio
// (al abrir la cámara o pasar a WhatsApp), al volver se recupera lo cargado.

export const CLAVE_BORRADOR = 'techoscan_borrador_nuevo';

/** Si el formulario tiene algo cargado por el usuario (un formulario vacío no se guarda). */
export const tieneDatos = (formData) => Boolean(
  formData?.cliente?.nombre?.trim()
  || formData?.cliente?.telefono?.trim()
  || formData?.ubicacion?.direccion?.trim()
  || formData?.imagen
  || formData?.trabajosSeleccionados?.length
  || (formData?.sectores || []).some((s) => s.poligono)
  || (formData?.sectores || []).length > 1
);

/** Lo que se guarda: sin la vista previa (es la misma foto) ni el presupuesto (se recalcula). */
export const serializarBorrador = (formData, paso, fecha = new Date()) => {
  const { imagenPreview, presupuesto, ...resto } = formData;
  return JSON.stringify({ version: 1, fecha: new Date(fecha).toISOString(), paso, formData: resto });
};

/** Borrador guardado o null si no hay o no sirve. */
export const interpretarBorrador = (texto) => {
  try {
    const datos = JSON.parse(texto);
    const f = datos?.formData;
    if (datos?.version !== 1 || !f || typeof f.cliente !== 'object' || !Array.isArray(f.sectores)) return null;
    return {
      fecha: datos.fecha,
      paso: Number.isInteger(datos.paso) && datos.paso >= 0 ? datos.paso : 0,
      formData: { ...f, imagenPreview: f.imagen || null, presupuesto: null },
    };
  } catch {
    return null;
  }
};

export const leerBorrador = () => {
  try {
    const texto = localStorage.getItem(CLAVE_BORRADOR);
    return texto ? interpretarBorrador(texto) : null;
  } catch {
    return null;
  }
};

/** Guarda el borrador. Si no entra (almacenamiento lleno) no rompe nada: devuelve false. */
export const guardarBorrador = (formData, paso) => {
  try {
    localStorage.setItem(CLAVE_BORRADOR, serializarBorrador(formData, paso));
    return true;
  } catch {
    return false;
  }
};

export const borrarBorrador = () => {
  try {
    localStorage.removeItem(CLAVE_BORRADOR);
  } catch {
    // nada que hacer
  }
};
