// Medidor por sectores (Etapa 2): fórmulas puras, sin React ni Leaflet.
// Especificación: docs/aquatech/03-especificacion-medidor.md.

/** Margen a favor por defecto (20%). Se configura en Configuración. */
export const MARGEN_POR_DEFECTO = 0.2;
/** Alto de babeta por defecto, en metros. */
export const BABETA_POR_DEFECTO = 0.3;
/** Inclinación por defecto, en grados (losa). */
export const INCLINACION_POR_DEFECTO = 2;

/** Límites de validación (inclusive). */
export const LIMITES = {
  inclinacionMin: 0,
  inclinacionMax: 60,
  babetaMin: 0,
  babetaMax: 1.5,
};

/** Si la medida de control difiere más que esto (5%) del dibujo, se avisa. */
export const UMBRAL_MEDIDA_CONTROL = 0.05;
/** Arriba de esta inclinación (grados) se avisa que hay que verificarla en obra. */
export const UMBRAL_PENDIENTE = 30;

// Tolerancia para que errores de coma flotante no crucen un umbral (ej.: 7,35 vs 7 da 5,000000000000008%).
const EPSILON = 1e-9;

const esNumero = (valor) => typeof valor === 'number' && Number.isFinite(valor);

/** Área real de un plano inclinado: área en planta / cos(inclinación). */
export const areaReal = (areaPlantaM2, inclinacionGrados) =>
  areaPlantaM2 / Math.cos((inclinacionGrados * Math.PI) / 180);

/** Área de babeta: tramos con parapeto × alto de babeta. */
export const areaBabeta = (perimetroConParapetoM, altoBabetaM) => perimetroConParapetoM * altoBabetaM;

/**
 * Errores de validación de un sector, en español claro. Lista vacía = sector válido.
 * Los valores tienen que ser números (la interfaz convierte lo que escribe el usuario).
 */
export const validarSector = (sector) => {
  const errores = [];
  const { inclinacionGrados, altoBabetaM, areaPlantaM2, perimetroConParapetoM } = sector || {};

  if (!esNumero(inclinacionGrados) || inclinacionGrados < LIMITES.inclinacionMin || inclinacionGrados > LIMITES.inclinacionMax) {
    errores.push('La inclinación tiene que ser un número entre 0° y 60°.');
  }
  if (!esNumero(altoBabetaM) || altoBabetaM < LIMITES.babetaMin || altoBabetaM > LIMITES.babetaMax) {
    errores.push('El alto de babeta tiene que ser un número entre 0 y 1,5 m.');
  }
  if (!esNumero(areaPlantaM2) || areaPlantaM2 <= 0) {
    errores.push('El área en planta tiene que ser mayor a 0 m². Dibujá el sector o cargá largo y ancho.');
  }
  if (!esNumero(perimetroConParapetoM) || perimetroConParapetoM < 0) {
    errores.push('El perímetro con parapeto tiene que ser un número mayor o igual a 0 m (0 si no hay parapeto).');
  }
  return errores;
};

/**
 * Avisos (no bloquean el cálculo):
 * - Medida de control: si |medida − esperada| / esperada > 5%. Si falta o no es válida, no avisa.
 * - Pendiente mayor a 30°.
 */
export const avisosSector = (sector) => {
  const avisos = [];
  const control = sector?.medidaControl;
  if (control && esNumero(control.esperadaM) && control.esperadaM > 0 && esNumero(control.medidaM)) {
    const diferencia = Math.abs(control.medidaM - control.esperadaM) / control.esperadaM;
    if (diferencia > UMBRAL_MEDIDA_CONTROL + EPSILON) {
      // Con un decimal por debajo de 10%: "5,1%" y no "5%", que parece no pasar el umbral
      const porcentaje = diferencia < 0.1
        ? (Math.round(diferencia * 1000) / 10).toLocaleString('es-AR')
        : String(Math.round(diferencia * 100));
      avisos.push(`El dibujo difiere ${porcentaje}% de lo medido. Revisá el contorno o usá modo manual.`);
    }
  }
  if (esNumero(sector?.inclinacionGrados) && sector.inclinacionGrados > UMBRAL_PENDIENTE) {
    avisos.push('En techos inclinados verificá la pendiente en obra: un error de 5° cambia mucho los m².');
  }
  return avisos;
};

const margenValido = (margen) => esNumero(margen) && margen >= 0;

/**
 * m² del sector con margen: (área real + babeta) × (1 + margen), sin redondear.
 * Devuelve null si el sector tiene errores de validación o el margen no es un número >= 0.
 */
export const m2Sector = (sector, margen = MARGEN_POR_DEFECTO) => {
  if (!margenValido(margen) || validarSector(sector).length > 0) return null;
  const real = areaReal(sector.areaPlantaM2, sector.inclinacionGrados);
  const babeta = areaBabeta(sector.perimetroConParapetoM, sector.altoBabetaM);
  return (real + babeta) * (1 + margen);
};

/**
 * Total a presupuestar: suma de m2Sector de los sectores con incluido === true.
 * - Los sectores incluidos con errores de validación se ignoran (no suman NaN);
 *   resumenSector los marca con sus errores para que la interfaz lo muestre.
 * - Sin sectores válidos incluidos devuelve 0.
 * - Si el margen no es un número >= 0 devuelve null (no hay total confiable).
 */
export const m2Total = (sectores = [], margen = MARGEN_POR_DEFECTO) => {
  if (!margenValido(margen)) return null;
  return sectores
    .filter((s) => s?.incluido === true)
    .map((s) => m2Sector(s, margen))
    .filter((m2) => m2 !== null)
    .reduce((acc, m2) => acc + m2, 0);
};

/**
 * Fila de la tabla de resumen: { areaPlanta, areaReal, areaBabeta, m2ConMargen, errores, avisos }.
 * Con errores, los valores calculados quedan en null (areaPlanta solo si es un número).
 */
export const resumenSector = (sector, margen = MARGEN_POR_DEFECTO) => {
  const errores = validarSector(sector);
  if (!margenValido(margen)) errores.push('El margen tiene que ser un número mayor o igual a 0.');
  const avisos = avisosSector(sector);
  const valido = errores.length === 0;
  return {
    areaPlanta: esNumero(sector?.areaPlantaM2) ? sector.areaPlantaM2 : null,
    areaReal: valido ? areaReal(sector.areaPlantaM2, sector.inclinacionGrados) : null,
    areaBabeta: valido ? areaBabeta(sector.perimetroConParapetoM, sector.altoBabetaM) : null,
    m2ConMargen: valido ? m2Sector(sector, margen) : null,
    errores,
    avisos,
  };
};

/**
 * Redondea hacia arriba a 0,5 m², solo para mostrar (134,47 → 134,5).
 * Ignora restos de coma flotante (100,0000000001 → 100). Sin valor → null.
 */
export const redondearParaMostrar = (m2) => (esNumero(m2) ? Math.ceil(m2 * 2 - EPSILON) / 2 || 0 : null); // || 0 evita -0

/**
 * Sector nuevo con los valores por defecto de la especificación.
 * `id` por defecto "sector-n": si la interfaz borra y renumera sectores, que pase un id único en `extra`.
 */
export const nuevoSector = (n, extra = {}) => ({
  id: `sector-${n}`,
  nombre: `Sector ${n}`,
  incluido: true,
  poligono: null,
  areaPlantaM2: 0,
  inclinacionGrados: INCLINACION_POR_DEFECTO,
  perimetroConParapetoM: 0,
  altoBabetaM: BABETA_POR_DEFECTO,
  fotos: [],
  ...extra,
});

/**
 * Sector en modo manual (sin dibujo): área = largo × ancho.
 * El perímetro con parapeto es por defecto el del rectángulo, 2 × (largo + ancho); se puede pasar otro.
 * `n` arma el id y el nombre por defecto; el resto de los campos (nombre, inclinación, babeta...) se pisan con `resto`.
 * Guarda largo y ancho en `manual` para poder editarlos después.
 */
export const sectorManual = ({ largo, ancho, n = 1, ...resto } = {}) => {
  const largoM = Number(largo);
  const anchoM = Number(ancho);
  return {
    ...nuevoSector(n),
    ...resto,
    poligono: null,
    areaPlantaM2: largoM * anchoM,
    perimetroConParapetoM: resto.perimetroConParapetoM ?? 2 * (largoM + anchoM),
    manual: { largoM, anchoM },
  };
};

/** m² del sector que van al presupuesto: con margen y redondeados hacia arriba a 0,5. Inválido → null. */
export const m2APresupuestar = (sector, margen = MARGEN_POR_DEFECTO) => redondearParaMostrar(m2Sector(sector, margen));

/**
 * Superficie a presupuestar: suma de los m² ya redondeados de cada sector incluido y válido.
 * Así coincide con la suma de las filas de mano de obra del presupuesto (una por sector).
 */
export const superficiePresupuestable = (sectores = [], margen = MARGEN_POR_DEFECTO) =>
  sectores
    .filter((s) => s?.incluido === true)
    .map((s) => m2APresupuestar(s, margen))
    .filter((m2) => m2 !== null)
    .reduce((acc, m2) => acc + m2, 0);
