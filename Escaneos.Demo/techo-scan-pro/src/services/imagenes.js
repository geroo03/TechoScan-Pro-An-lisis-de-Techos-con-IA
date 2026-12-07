// Fotos: se achican antes de guardarlas, porque localStorage tiene un límite de ~5 MB.

/** Tamaño final (ancho, alto) para que el lado mayor no pase de maxLado, sin agrandar nunca. */
export const medidasReducidas = (ancho, alto, maxLado = 1600) => {
  const escala = Math.min(1, maxLado / Math.max(ancho, alto));
  return { ancho: Math.round(ancho * escala), alto: Math.round(alto * escala) };
};

/** Imagen (data URL o File) → JPEG reducido como data URL. */
export const comprimirImagen = (origen, { maxLado = 1600, calidad = 0.7 } = {}) =>
  new Promise((resolve, reject) => {
    const url = typeof origen === 'string' ? origen : URL.createObjectURL(origen);
    const img = new Image();
    img.onload = () => {
      const { ancho, alto } = medidasReducidas(img.naturalWidth, img.naturalHeight, maxLado);
      const canvas = document.createElement('canvas');
      canvas.width = ancho;
      canvas.height = alto;
      canvas.getContext('2d').drawImage(img, 0, 0, ancho, alto);
      if (typeof origen !== 'string') URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', calidad));
    };
    img.onerror = () => {
      if (typeof origen !== 'string') URL.revokeObjectURL(url);
      reject(new Error('No se pudo leer la imagen.'));
    };
    img.src = url;
  });
