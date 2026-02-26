# 🏠 TechoScan Pro

Sistema de escaneo y presupuesto para impermeabilización de techos.

## 📋 Descripción

**TechoScan Pro** es una aplicación SPA (Single Page Application) demo para portafolio que simula un sistema profesional de análisis y presupuesto para trabajos de impermeabilización de techos. Incluye:

- 📷 Escaneo de techos con análisis de IA simulado
- 📐 Cálculo automático de materiales y costos
- 🎨 Visualización 2D y 3D del techo
- 🗺️ Integración con mapas (Leaflet/OpenStreetMap)
- 📄 Generación de reportes PDF
- 🤖 Asistente IA (BALO) para consultas

## 🚀 Tecnologías

- **React 18** + **Vite** - Framework y bundler
- **Tailwind CSS** - Estilos utilitarios
- **Three.js** + **React Three Fiber** - Visualización 3D
- **Leaflet** + **React Leaflet** - Mapas interactivos
- **jsPDF** - Generación de PDFs
- **LocalStorage** - Persistencia de datos

## 📦 Instalación

```bash
# Clonar o navegar al directorio
cd techo-scan-pro

# Instalar dependencias
npm install

# Iniciar servidor de desarrollo
npm run dev
```

## 🎯 Características

### 1. Escaneo de Techo
- Subida de imágenes del techo
- Análisis simulado con IA que detecta:
  - Grietas y fisuras
  - Desgaste superficial
  - Zonas de acumulación de agua
  - Condición general

### 2. Datos del Proyecto
- Información del cliente
- Ubicación con geocodificación
- Tipo de techo (Losa, Chapa, Teja, etc.)
- Condición actual
- Dimensiones y superficie

### 3. Catálogo de Trabajos
12+ tipos de trabajos disponibles:
- Impermeabilización Acrílica
- Impermeabilización Asfáltica
- Membrana PVC/TPO
- Sellado de grietas
- Pintura reflectiva
- Poliuretano proyectado
- Y más...

### 4. Cálculo Automático
- Materiales necesarios
- Costo de mano de obra
- Margen de ganancia configurable
- IVA
- Tiempo estimado de trabajo
- Garantía

### 5. Visualizaciones
- **Vista 2D**: Plano superior con dimensiones
- **Vista 3D**: Modelo interactivo con Three.js
- **Mapa**: Ubicación del proyecto

### 6. Generación de PDF
Reporte profesional que incluye:
- Datos del cliente
- Ubicación
- Características del techo
- Desglose de trabajos
- Presupuesto total

### 7. Asistente IA (BALO)
Chat interactivo que responde consultas sobre:
- Tipos de impermeabilización
- Recomendaciones según condición
- Mantenimiento
- Costos estimados

## 🎨 Diseño

- **Modo Claro/Oscuro** con toggle
- **Diseño Responsivo** para móvil y desktop
- **Animaciones suaves** en transiciones
- **Paleta profesional** azul/slate

## 📁 Estructura del Proyecto

```
techo-scan-pro/
├── public/
│   ├── favicon.svg
│   └── _redirects
├── src/
│   ├── components/          # Componentes UI reutilizables
│   │   ├── Button.jsx
│   │   ├── Card.jsx
│   │   ├── Input.jsx
│   │   ├── Layout.jsx
│   │   ├── Modal.jsx
│   │   ├── Select.jsx
│   │   ├── Stepper.jsx
│   │   ├── Toast.jsx
│   │   └── index.js
│   ├── context/             # Estado global
│   │   └── AppContext.jsx
│   ├── pages/               # Páginas de la app
│   │   ├── Dashboard.jsx
│   │   ├── NuevoEscaneo.jsx
│   │   ├── Proyectos.jsx
│   │   ├── DetalleProyecto.jsx
│   │   ├── Configuracion.jsx
│   │   └── index.js
│   ├── services/            # Lógica de negocio
│   │   ├── storage.js       # LocalStorage
│   │   ├── calculations.js  # Cálculos
│   │   └── aiService.js     # IA simulada
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── index.html
├── package.json
├── tailwind.config.js
├── vite.config.js
└── README.md
```

## 🔮 Escalabilidad Futura

### Backend Real
- API REST con Node.js/Express o Python/FastAPI
- Base de datos PostgreSQL/MongoDB
- Autenticación JWT
- Almacenamiento de imágenes en S3

### IA Real
- TensorFlow/PyTorch para detección de daños
- Modelo entrenado con imágenes de techos
- OCR para documentos
- Procesamiento de imágenes en tiempo real

### Funcionalidades Adicionales
- **Realidad Aumentada (AR)**: Superponer trabajos sobre foto
- **Historial de clientes**: CRM integrado
- **Cotizaciones automáticas**: Envío por email/WhatsApp
- **Agenda de trabajos**: Calendario y asignación
- **Inventario**: Control de materiales
- **Reportes avanzados**: Analytics y métricas
- **Multi-idioma**: i18n
- **PWA**: Instalable y offline

### Integraciones
- Google Maps / Mapbox para geocodificación
- Stripe/PayPal para pagos
- Twilio/SendGrid para notificaciones
- Calendario de Google/Outlook
- ERP/CRM existentes

## 🧪 Demo

Esta es una aplicación demo para portafolio. Los datos se almacenan localmente en el navegador usando LocalStorage.

## 📄 Licencia

Demo para fines educativos y de portafolio.

---

Desarrollado con ❤️ para demostrar habilidades en React, Three.js, y desarrollo frontend moderno.
