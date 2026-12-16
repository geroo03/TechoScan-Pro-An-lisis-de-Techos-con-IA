// Envío del presupuesto por WhatsApp (Etapa 3). Funciones puras, salvo compartirPDF.

/**
 * Teléfono argentino como lo pide wa.me: 549 + característica + número, sin 0 ni 15.
 * Acepta "351 613-4658", "0351 15 613-4658", "+54 9 351 6134658", "5493516134658"...
 * Devuelve null si no se puede armar un número de 10 dígitos (característica + número).
 */
export const telefonoWhatsApp = (texto) => {
  let d = String(texto || '').replace(/\D/g, '');
  if (d.startsWith('549')) d = d.slice(3);
  else if (d.startsWith('54') && d.length >= 12) d = d.slice(2);
  d = d.replace(/^0+/, '');
  if (d.length === 12) {
    // Tiene el 15 después de la característica (2, 3 o 4 dígitos). Córdoba (351) primero.
    const largo = [3, 4, 2].find((n) => d.slice(n, n + 2) === '15');
    if (largo === undefined) return null;
    d = d.slice(0, largo) + d.slice(largo + 2);
  }
  return d.length === 10 ? `549${d}` : null;
};

/** Enlace de wa.me con texto. Sin teléfono válido abre WhatsApp para elegir el contacto. */
export const enlaceWhatsApp = (telefono, texto) => {
  const numero = telefonoWhatsApp(telefono);
  return `https://wa.me/${numero || ''}?text=${encodeURIComponent(texto || '')}`;
};

/** Mensaje corto que acompaña al PDF. */
export const textoEnvio = ({ cliente, numero, empresa }) => {
  const nombre = (cliente || '').trim().split(/\s+/)[0];
  return [
    `Hola${nombre ? ` ${nombre}` : ''}, te paso el presupuesto${numero ? ` N° ${numero}` : ''} de ${empresa || 'AquaTech Solutions'}`,
    'con el croquis del área a tratar. Cualquier duda, escribime.',
  ].join(' ');
};

/**
 * Comparte el PDF con la Web Share API si el navegador puede compartir archivos (Android, iPhone).
 * Devuelve 'compartido', 'cancelado' (el usuario cerró la hoja de compartir) o 'no-soportado'.
 */
export const compartirPDF = async (blob, nombreArchivo, texto) => {
  if (typeof navigator === 'undefined' || !navigator.canShare || typeof File === 'undefined') return 'no-soportado';
  const archivo = new File([blob], nombreArchivo, { type: 'application/pdf' });
  if (!navigator.canShare({ files: [archivo] })) return 'no-soportado';
  try {
    await navigator.share({ files: [archivo], text: texto });
    return 'compartido';
  } catch (error) {
    if (error?.name === 'AbortError') return 'cancelado';
    return 'no-soportado';
  }
};

/**
 * Si es un celular o tablet (Android, iPhone, iPad). En la compu Chrome también deja "compartir"
 * archivos, pero abre el menú del sistema y no WhatsApp: ahí conviene descargar y abrir wa.me.
 * El iPad se presenta como Mac: se reconoce porque tiene pantalla táctil.
 */
export const esCelular = ({ userAgent = '', userAgentData, maxTouchPoints = 0 } = {}) => {
  if (typeof userAgentData?.mobile === 'boolean' && userAgentData.mobile) return true;
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(userAgent)) return true;
  return /Macintosh/i.test(userAgent) && maxTouchPoints > 1;
};

/** Si conviene compartir el PDF con la hoja de compartir del sistema (celular que lo permite). */
export const puedeCompartirArchivos = () => {
  try {
    if (typeof navigator === 'undefined' || !navigator.canShare || typeof File === 'undefined') return false;
    if (!esCelular(navigator)) return false;
    return navigator.canShare({ files: [new File(['%PDF'], 'prueba.pdf', { type: 'application/pdf' })] });
  } catch {
    return false;
  }
};
