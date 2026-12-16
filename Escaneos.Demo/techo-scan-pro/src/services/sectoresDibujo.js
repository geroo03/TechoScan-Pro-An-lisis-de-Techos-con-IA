// Cómo un dibujo sobre el mapa se vuelve un sector (y vuelve a modo manual). Funciones puras.
// Las medidas (área y perímetro) las calcula services/geo.js; acá no se importa turf para que
// esto pueda ir en el bundle inicial sin sumar peso.

/** Colores de los sectores, en el mismo orden en el mapa y en la lista. Contraste AA sobre blanco. */
export const COLORES_SECTOR = ['#1d4ed8', '#c2410c', '#15803d', '#7e22ce', '#be123c', '#0e7490', '#a16207', '#4338ca'];
/** Color de los sectores que no entran en el trabajo. */
export const COLOR_EXCLUIDO = '#64748b';

/** Color del sector según su posición en la lista (0, 1, 2...) y si entra en el trabajo. */
export const colorSector = (indice, incluido = true) =>
  (incluido ? COLORES_SECTOR[((indice % COLORES_SECTOR.length) + COLORES_SECTOR.length) % COLORES_SECTOR.length] : COLOR_EXCLUIDO);

/**
 * Un sector "todavía sin área" que puede tomar el próximo dibujo: no tiene polígono y o bien no tiene
 * área, o bien sus medidas son las que vienen por defecto (nadie tocó largo ni ancho).
 */
export const esperaDibujo = (sector) =>
  Boolean(sector) && !sector.poligono && (!(sector.areaPlantaM2 > 0) || !sector.medidasEditadas);

/**
 * Sector con el polígono dibujado. El área en planta pasa a ser la del dibujo y el largo con
 * parapeto sigue al perímetro del dibujo mientras no se haya editado a mano (`parapetoEditado`).
 * Se borran el largo y el ancho manuales: si después se pasa a modo manual hay que cargarlos.
 */
export const conPoligono = (sector, poligono, { areaM2, perimetroM }) => {
  const { manual, medidasEditadas, ...resto } = sector;
  return {
    ...resto,
    poligono,
    areaPlantaM2: areaM2,
    ...(sector.parapetoEditado ? {} : { perimetroConParapetoM: perimetroM }),
  };
};

/**
 * Agrega un dibujo nuevo a la lista: si hay un sector esperando dibujo (ver esperaDibujo) usa el
 * primero; si no, crea uno con `crearSector(n)` (n = número que le toca en la lista).
 * Devuelve { sectores, id } con el id del sector que recibió el dibujo.
 */
export const agregarDibujo = (sectores, poligono, medidas, crearSector) => {
  const i = sectores.findIndex(esperaDibujo);
  if (i >= 0) {
    const sector = conPoligono(sectores[i], poligono, medidas);
    return { sectores: sectores.map((s, j) => (j === i ? sector : s)), id: sector.id };
  }
  const sector = conPoligono(crearSector(sectores.length + 1), poligono, medidas);
  return { sectores: [...sectores, sector], id: sector.id };
};

/** Cambia el polígono de un sector ya dibujado (vértices editados). Si el id no existe, no cambia nada. */
export const actualizarDibujo = (sectores, id, poligono, medidas) =>
  sectores.map((s) => (s.id === id ? conPoligono(s, poligono, medidas) : s));

/**
 * Sector sin dibujo (modo manual): se borra el polígono y hay que cargar largo × ancho.
 * El área queda vacía para que la validación pida las medidas; el largo con parapeto se conserva.
 */
export const aModoManual = (sector) => ({
  ...sector,
  poligono: null,
  areaPlantaM2: NaN,
  manual: { largoM: NaN, anchoM: NaN },
});
