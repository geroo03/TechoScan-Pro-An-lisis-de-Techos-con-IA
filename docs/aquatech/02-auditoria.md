# 02. Auditoría del código actual (3 de diciembre de 2026)

Repo: `geroo03/TechoScan-Pro-An-lisis-de-Techos-con-IA`, carpeta `Escaneos.Demo/techo-scan-pro/`.
Último commit revisado: 26/02/2026 ("Add files via upload").
Revisado: servicios completos (`calculations.js`, `storage.js`, `aiService.js`), las partes de medición,
mapa y PDF de `NuevoEscaneo.jsx` y `DetalleProyecto.jsx`, y `npm audit --package-lock-only`.
**No se ejecutó la app ni se probó en un celular.** Verificá cada punto antes de arreglarlo.

Versión completa con explicaciones: https://claude.ai/artifact/QbxjzuxC2KrfNYdcRAsDFD

| # | Gravedad | Dónde (`src/`) | Problema | Arreglo |
| --- | --- | --- | --- | --- |
| 1 | Crítico | `services/aiService.js` | `analizarImagenTecho` elige 2 a 4 problemas al azar (`Math.random()`) y devuelve "confianza" 75–95%. `chatConBALO` da respuestas fijas con precios que no son de AquaTech ("$85/m²"). | Sacarlo de la interfaz. Nunca mostrar algo aleatorio como diagnóstico. |
| 2 | Crítico | `services/calculations.js` (`CATALOGO_TRABAJOS`) | Precios por m² y garantías hardcodeados que no son de AquaTech. | Catálogo de `01-contexto-negocio.md`, editable, precios vacíos. |
| 3 | Alto | `calculations.js` (`formatearMoneda`, `formatearSuperficie`), `storage.js`, `NuevoEscaneo.jsx` línea ~80 | Moneda MXN, `es-MX`, IVA 16%, coordenadas por defecto de Ciudad de México (19.4326, -99.1332). | ARS, `es-AR`, IVA configurable sin default, centro en Córdoba. |
| 4 | Alto | `NuevoEscaneo.jsx` (`handleDimensionChange`) | Superficie = largo × ancho. Sin pendiente, babetas, sectores ni mapa. | Medidor por sectores (`03-especificacion-medidor.md`). |
| 5 | Alto | `calculations.js` (`calcularPresupuesto`) | "Margen" = ganancia % sobre el subtotal, no margen de m². Material +10% fijo. Se suma mano de obra por m² aparte del precio por m² de cada trabajo (doble cobro si ese precio ya la incluye). Factores de dificultad/condición inventados. | Separar: m² medidos → m² con margen → mano de obra (precio × m²) → materiales. Factores solo si Martín los define. |
| 6 | Alto | `package.json` | `npm audit`: 18 vulnerabilidades (1 baja, 7 moderadas, 8 altas, 2 críticas). Llegan al navegador: **jspdf** (crítica, DoS/ReDoS) y **react-router** (alta, open redirect). El resto son herramientas de build: vite, rollup, postcss, cross-spawn, picomatch, nanoid, browserslist, source-map-js. | Actualizar `jspdf`, `react-router-dom`, `vite` (y lo que arrastren). Probar el PDF después. |
| 7 | Medio | `services/storage.js` | Todo en localStorage, incluidas fotos en base64 (límite ~5 MB). `saveProyectos` devuelve `false` al fallar pero `addProyecto` lo ignora: falla sin aviso. Se pierde todo si se borra el navegador. | Comprimir fotos, avisar errores, exportar/importar respaldo JSON. Evaluar IndexedDB para fotos. |
| 8 | Medio | `storage.js` (`getConfiguracion`) | Empresa por defecto "TechoScan Pro, Av. Principal #123, Ciudad" sale en el PDF. | Datos de AquaTech por defecto. |
| 9 | Medio | `storage.js` (`exportProyectosCSV`) | No escapa `"` dentro de celdas; celdas que empiezan con `=`, `+`, `-`, `@` se ejecutan como fórmula en Excel (CSV injection). | Duplicar comillas y anteponer `'` a esas celdas. |
| 10 | Medio | README | Dice "Ubicación con geocodificación" pero no hay geocodificación en el código. | Implementarla (etapa 2) o corregir el README. |
| 11 | Bajo | Proyecto | No es PWA ni app Android (sin manifest ni service worker). | Etapa 4. |
| 12 | Bajo | Proyecto | Sin tests. | Vitest para fórmulas de m² y presupuesto. |

Lo que está bien y conviene conservar: el flujo por pasos (`Stepper`), el PDF con jsPDF,
el mapa con React Leaflet, el modo oscuro, el manejo de errores con `try/catch` en `storage.js`.
