# Medidor y presupuestos de AquaTech

Herramienta interna de AquaTech Solutions (impermeabilizaciones, Córdoba) para cargar los datos de un techo, elegir el sistema y armar el presupuesto de mano de obra. La usa Martín desde el celular. Los datos del negocio salen de `docs/aquatech/01-contexto-negocio.md` (en la raíz del repo) y lo que falta confirmar está en `docs/aquatech/PENDIENTES.md`.

Etapa actual: **1, limpieza y seguridad**. El medidor por sectores con mapa (etapa 2), el PDF con el formato del presupuesto en papel y el croquis (etapa 3) y la instalación en Android (etapa 4) vienen después.

## Cómo correrla

Necesita Node 20.19 o más nuevo (probada con Node 24).

```bash
cd Escaneos.Demo/techo-scan-pro
npm ci          # instala las dependencias exactas del package-lock
npm run dev     # http://localhost:5173
npm test        # tests de las funciones de cálculo, CSV, configuración y respaldo (Vitest)
npm run build   # build de producción en dist/
npm run preview # sirve dist/ para revisarla
```

Se publica en Netlify con `netlify.toml` (build `npm run build`, carpeta `dist`).

## Variables de entorno

Por ahora ninguna. Cuando se sumen servicios externos (mapa satelital, buscador de direcciones), las claves van en un `.env` con nombres `VITE_*` y se documentan en `.env.example` sin valores. **Una clave que usa el navegador queda a la vista de cualquiera:** tiene que estar restringida por dominio en el panel del proveedor. `.env` está en `.gitignore`.

## Pantallas

| Pantalla | Qué hace |
| --- | --- |
| Inicio | Resumen de proyectos y acceso rápido a un presupuesto nuevo. |
| Nuevo presupuesto | Asistente en 5 pasos: foto (opcional), datos del cliente y del techo (largo × ancho), sistema, cálculo y resumen. Si un sistema elegido no tiene precio, lo avisa y no deja avanzar. |
| Proyectos | Lista con búsqueda y estado. |
| Detalle | Datos, planta 2D, ubicación en el mapa, foto y descarga del PDF. |
| Configuración | Datos de la empresa, condición fiscal e IVA (vacíos hasta que los defina el contador), precio por m² de cada sistema, respaldo en JSON y planilla CSV. |

## Cómo calcula

Precio por m² del sistema × superficie, por cada sistema elegido. Sin factores de dificultad ni margen: el precio por m² es el de Martín. Los materiales no se calculan (no hay rendimientos confirmados). El IVA se suma solo si hay un porcentaje cargado en Configuración. Los precios iniciales son los publicados el 27/11/2026 para techos vírgenes; se editan en Configuración. Ver `src/services/calculations.js`.

## Dónde se guardan los datos

En el `localStorage` del navegador: si se borran los datos del navegador, se pierde todo. Por eso en Configuración está **Descargar respaldo** (un JSON con proyectos y configuración) e **Importar respaldo**. Las fotos se achican a 1600 px antes de guardarlas. Si el almacenamiento se llena, la app avisa y no da el proyecto por guardado.

## Estructura

```
src/
  services/        lógica sin React, con tests en __tests__/
    calculations.js  sistemas, garantías, precios y cálculo del presupuesto
    storage.js       localStorage, configuración por defecto, respaldo y CSV
    csv.js           CSV seguro (escapa comillas y fórmulas)
    imagenes.js      compresión de fotos
  context/AppContext.jsx  estado global y avisos
  pages/           Dashboard, NuevoEscaneo, Proyectos, DetalleProyecto, Configuracion
  components/      botones, campos, tarjetas, layout
public/            logos de AquaTech, favicon, _redirects
```

React 18, Vite 8, Tailwind 3, React Router 7, Leaflet y jsPDF 4.
