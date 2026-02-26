import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment } from '@react-three/drei';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { useApp } from '../context/AppContext';
import { Card, Button, Select, StatusBadge, Modal, Loading } from '../components';
import { 
  CATALOGO_TRABAJOS, 
  TIPOS_TECHO, 
  CONDICIONES_TECHO,
  formatearMoneda,
  formatearSuperficie
} from '../services/calculations';
import { generarResumenIA, chatConBALO } from '../services/aiService';

// Fix para iconos de Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// Iconos
const ArrowLeftIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
  </svg>
);

const DownloadIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
  </svg>
);

const PrinterIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
  </svg>
);

const CubeIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
  </svg>
);

const MapIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const SparklesIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
  </svg>
);

const ChatIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
  </svg>
);

// Componente 3D del techo
const Roof3D = ({ tipo, largo, ancho, condicion }) => {
  const condicionColor = {
    excelente: '#22c55e',
    bueno: '#84cc16',
    regular: '#eab308',
    malo: '#f97316',
    critico: '#ef4444'
  };
  
  const color = condicionColor[condicion] || '#94a3b8';
  const scaleX = Math.min(largo / 10, 2);
  const scaleZ = Math.min(ancho / 10, 2);

  return (
    <group>
      {/* Base/Paredes */}
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[scaleX * 4, 1, scaleZ * 4]} />
        <meshStandardMaterial color="#e2e8f0" />
      </mesh>
      
      {/* Techo según tipo */}
      {tipo === 'losa' ? (
        // Losa plana
        <mesh position={[0, 1.1, 0]}>
          <boxGeometry args={[scaleX * 4.2, 0.2, scaleZ * 4.2]} />
          <meshStandardMaterial color={color} />
        </mesh>
      ) : tipo === 'chapa' || tipo === 'teja' ? (
        // Techo a dos aguas
        <group position={[0, 1, 0]}>
          <mesh position={[0, 0.5, scaleZ]} rotation={[Math.PI / 6, 0, 0]}>
            <boxGeometry args={[scaleX * 4.2, 0.1, scaleZ * 2.5]} />
            <meshStandardMaterial color={color} />
          </mesh>
          <mesh position={[0, 0.5, -scaleZ]} rotation={[-Math.PI / 6, 0, 0]}>
            <boxGeometry args={[scaleX * 4.2, 0.1, scaleZ * 2.5]} />
            <meshStandardMaterial color={color} />
          </mesh>
        </group>
      ) : (
        // Default: losa
        <mesh position={[0, 1.1, 0]}>
          <boxGeometry args={[scaleX * 4.2, 0.2, scaleZ * 4.2]} />
          <meshStandardMaterial color={color} />
        </mesh>
      )}
      
      {/* Grid de referencia */}
      <gridHelper args={[10, 10, '#94a3b8', '#e2e8f0']} position={[0, 0, 0]} />
    </group>
  );
};

// Vista 2D del techo
const Roof2D = ({ largo, ancho, trabajos }) => {
  const canvasRef = useRef(null);
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    
    // Limpiar
    ctx.clearRect(0, 0, width, height);
    
    // Escala
    const padding = 40;
    const maxDim = Math.max(largo, ancho);
    const scale = (Math.min(width, height) - padding * 2) / maxDim;
    
    const rectWidth = largo * scale;
    const rectHeight = ancho * scale;
    const startX = (width - rectWidth) / 2;
    const startY = (height - rectHeight) / 2;
    
    // Fondo del techo
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(startX, startY, rectWidth, rectHeight);
    
    // Borde
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 2;
    ctx.strokeRect(startX, startY, rectWidth, rectHeight);
    
    // Grid interior
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 0.5;
    const gridSize = scale * 2; // 2 metros
    
    for (let x = startX + gridSize; x < startX + rectWidth; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, startY);
      ctx.lineTo(x, startY + rectHeight);
      ctx.stroke();
    }
    
    for (let y = startY + gridSize; y < startY + rectHeight; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(startX, y);
      ctx.lineTo(startX + rectWidth, y);
      ctx.stroke();
    }
    
    // Dimensiones
    ctx.fillStyle = '#0c4a6e';
    ctx.font = '12px Inter, sans-serif';
    ctx.textAlign = 'center';
    
    // Largo (arriba)
    ctx.fillText(`${largo}m`, width / 2, startY - 10);
    
    // Ancho (derecha)
    ctx.save();
    ctx.translate(startX + rectWidth + 20, height / 2);
    ctx.rotate(Math.PI / 2);
    ctx.fillText(`${ancho}m`, 0, 0);
    ctx.restore();
    
    // Superficie en el centro
    ctx.font = 'bold 14px Inter, sans-serif';
    ctx.fillStyle = '#0284c7';
    ctx.fillText(`${largo * ancho} m²`, width / 2, height / 2);
    
    // Indicadores de trabajos
    if (trabajos && trabajos.length > 0) {
      ctx.font = '10px Inter, sans-serif';
      trabajos.slice(0, 3).forEach((trabajo, i) => {
        const info = CATALOGO_TRABAJOS.find(t => t.id === trabajo);
        if (info) {
          ctx.fillStyle = info.color;
          ctx.fillRect(startX + 10, startY + 10 + i * 20, 10, 10);
          ctx.fillStyle = '#334155';
          ctx.textAlign = 'left';
          ctx.fillText(info.nombre, startX + 25, startY + 18 + i * 20);
        }
      });
    }
  }, [largo, ancho, trabajos]);

  return (
    <canvas 
      ref={canvasRef} 
      width={400} 
      height={300}
      className="w-full h-auto bg-white dark:bg-slate-800 rounded-xl"
    />
  );
};

// Componente de Chat con IA
const ChatIA = ({ proyecto }) => {
  const [mensajes, setMensajes] = useState([
    { tipo: 'asistente', mensaje: '¡Hola! Soy BALO, tu asistente de impermeabilización. ¿En qué puedo ayudarte con este proyecto?' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const chatRef = useRef(null);

  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [mensajes]);

  const enviarMensaje = async () => {
    if (!input.trim() || loading) return;
    
    const nuevoMensaje = { tipo: 'usuario', mensaje: input };
    setMensajes(prev => [...prev, nuevoMensaje]);
    setInput('');
    setLoading(true);
    
    try {
      const respuesta = await chatConBALO(input, {
        superficie: proyecto.superficie,
        tipoTecho: proyecto.techo?.tipo,
        condicion: proyecto.techo?.condicion
      });
      setMensajes(prev => [...prev, respuesta]);
    } catch (error) {
      setMensajes(prev => [...prev, { tipo: 'asistente', mensaje: 'Lo siento, hubo un error. Intenta de nuevo.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-80">
      <div ref={chatRef} className="flex-1 overflow-y-auto space-y-3 p-3">
        {mensajes.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.tipo === 'usuario' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${
              msg.tipo === 'usuario'
                ? 'bg-primary-600 text-white rounded-br-sm'
                : 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white rounded-bl-sm'
            }`}>
              {msg.mensaje}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-slate-100 dark:bg-slate-700 p-3 rounded-2xl rounded-bl-sm">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
      </div>
      
      <div className="p-3 border-t border-slate-200 dark:border-slate-700">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && enviarMensaje()}
            placeholder="Escribe tu pregunta..."
            className="flex-1 px-4 py-2 bg-slate-100 dark:bg-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
          <Button size="sm" onClick={enviarMensaje} disabled={loading}>
            Enviar
          </Button>
        </div>
      </div>
    </div>
  );
};

const DetalleProyecto = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { obtenerProyecto, actualizarProyecto, showToast } = useApp();
  
  const [proyecto, setProyecto] = useState(null);
  const [loading, setLoading] = useState(true);
  const [vista3D, setVista3D] = useState(true);
  const [resumenIA, setResumenIA] = useState(null);
  const [generandoPDF, setGenerandoPDF] = useState(false);
  const [showChat, setShowChat] = useState(false);

  useEffect(() => {
    const cargar = async () => {
      const data = obtenerProyecto(id);
      if (data) {
        setProyecto(data);
        // Generar resumen IA
        const resumen = await generarResumenIA(data);
        setResumenIA(resumen);
      } else {
        showToast('Proyecto no encontrado', 'error');
        navigate('/proyectos');
      }
      setLoading(false);
    };
    cargar();
  }, [id]);

  const handleCambiarEstado = (nuevoEstado) => {
    const actualizado = actualizarProyecto(id, { estado: nuevoEstado });
    if (actualizado) {
      setProyecto(actualizado);
    }
  };

  const handleGenerarPDF = async () => {
    setGenerandoPDF(true);
    try {
      const { default: jsPDF } = await import('jspdf');
      const doc = new jsPDF();
      
      // Header
      doc.setFillColor(37, 99, 235);
      doc.rect(0, 0, 210, 40, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(24);
      doc.text('TechoScan Pro', 20, 25);
      doc.setFontSize(12);
      doc.text('Presupuesto de Impermeabilización', 20, 35);
      
      // Info del cliente
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(14);
      doc.text('Datos del Cliente', 20, 55);
      doc.setFontSize(11);
      doc.text(`Nombre: ${proyecto.cliente?.nombre || 'N/A'}`, 20, 65);
      doc.text(`Teléfono: ${proyecto.cliente?.telefono || 'N/A'}`, 20, 72);
      doc.text(`Email: ${proyecto.cliente?.email || 'N/A'}`, 20, 79);
      
      // Ubicación
      doc.setFontSize(14);
      doc.text('Ubicación', 110, 55);
      doc.setFontSize(11);
      doc.text(`Dirección: ${proyecto.ubicacion?.direccion || 'N/A'}`, 110, 65);
      doc.text(`Ciudad: ${proyecto.ubicacion?.ciudad || 'N/A'}`, 110, 72);
      doc.text(`C.P.: ${proyecto.ubicacion?.codigoPostal || 'N/A'}`, 110, 79);
      
      // Datos del techo
      const tipoTecho = TIPOS_TECHO.find(t => t.id === proyecto.techo?.tipo);
      const condicion = CONDICIONES_TECHO.find(c => c.id === proyecto.techo?.condicion);
      
      doc.setFontSize(14);
      doc.text('Características del Techo', 20, 95);
      doc.setFontSize(11);
      doc.text(`Tipo: ${tipoTecho?.nombre || 'N/A'}`, 20, 105);
      doc.text(`Condición: ${condicion?.nombre || 'N/A'}`, 20, 112);
      doc.text(`Superficie: ${proyecto.superficie || 0} m²`, 20, 119);
      doc.text(`Dimensiones: ${proyecto.dimensiones?.largo || 0}m x ${proyecto.dimensiones?.ancho || 0}m`, 20, 126);
      
      // Trabajos
      doc.setFontSize(14);
      doc.text('Trabajos Incluidos', 20, 142);
      doc.setFontSize(10);
      let yPos = 152;
      proyecto.presupuesto?.detalleTrabajos?.forEach((trabajo, idx) => {
        doc.text(`• ${trabajo.nombre}: ${formatearMoneda(trabajo.costoFinal)}`, 25, yPos);
        yPos += 7;
      });
      
      // Presupuesto
      doc.setFillColor(241, 245, 249);
      doc.rect(15, yPos + 5, 180, 50, 'F');
      doc.setFontSize(14);
      doc.text('Resumen del Presupuesto', 20, yPos + 18);
      doc.setFontSize(11);
      doc.text(`Subtotal Trabajos: ${formatearMoneda(proyecto.presupuesto?.subtotalTrabajos || 0)}`, 25, yPos + 28);
      doc.text(`Mano de Obra: ${formatearMoneda(proyecto.presupuesto?.costoManoObra || 0)}`, 25, yPos + 35);
      doc.text(`IVA (${proyecto.presupuesto?.iva?.porcentaje || 16}%): ${formatearMoneda(proyecto.presupuesto?.iva?.monto || 0)}`, 25, yPos + 42);
      doc.setFontSize(14);
      doc.setTextColor(37, 99, 235);
      doc.text(`TOTAL: ${formatearMoneda(proyecto.presupuesto?.total || 0)}`, 120, yPos + 42);
      
      // Footer
      doc.setTextColor(128, 128, 128);
      doc.setFontSize(9);
      doc.text(`Generado el ${new Date().toLocaleDateString('es-ES')} - TechoScan Pro`, 20, 280);
      doc.text(`Tiempo estimado: ${proyecto.presupuesto?.diasEstimados || 'N/A'} días | Garantía: ${proyecto.presupuesto?.garantiaMaxima || 'N/A'} años`, 20, 287);
      
      doc.save(`presupuesto_${proyecto.cliente?.nombre?.replace(/\s+/g, '_') || 'proyecto'}_${id}.pdf`);
      showToast('PDF generado correctamente', 'success');
    } catch (error) {
      console.error('Error generando PDF:', error);
      showToast('Error al generar PDF', 'error');
    } finally {
      setGenerandoPDF(false);
    }
  };

  if (loading) {
    return <Loading text="Cargando proyecto..." />;
  }

  if (!proyecto) {
    return null;
  }

  const tipoTecho = TIPOS_TECHO.find(t => t.id === proyecto.techo?.tipo);
  const condicion = CONDICIONES_TECHO.find(c => c.id === proyecto.techo?.condicion);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => navigate('/proyectos')} icon={ArrowLeftIcon}>
            Volver
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              {proyecto.cliente?.nombre || 'Proyecto sin nombre'}
            </h1>
            <p className="text-slate-500 dark:text-slate-400">
              {proyecto.ubicacion?.direccion || 'Sin dirección'}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <Select
            value={proyecto.estado}
            onChange={(e) => handleCambiarEstado(e.target.value)}
            options={[
              { value: 'pendiente', label: 'Pendiente' },
              { value: 'en_proceso', label: 'En Proceso' },
              { value: 'completado', label: 'Completado' }
            ]}
            className="w-40"
          />
          <Button 
            variant="secondary" 
            onClick={() => window.print()}
            icon={PrinterIcon}
          >
            Imprimir
          </Button>
          <Button 
            onClick={handleGenerarPDF}
            loading={generandoPDF}
            icon={DownloadIcon}
          >
            Descargar PDF
          </Button>
        </div>
      </div>

      {/* Grid principal */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Columna izquierda - Info */}
        <div className="space-y-6">
          {/* Datos del cliente */}
          <Card title="Cliente">
            <div className="space-y-2">
              <p className="font-semibold text-slate-900 dark:text-white">{proyecto.cliente?.nombre}</p>
              {proyecto.cliente?.telefono && (
                <p className="text-sm text-slate-600 dark:text-slate-300">Tel: {proyecto.cliente.telefono}</p>
              )}
              {proyecto.cliente?.email && (
                <p className="text-sm text-slate-600 dark:text-slate-300">Email: {proyecto.cliente.email}</p>
              )}
            </div>
          </Card>

          {/* Características del techo */}
          <Card title="Techo">
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Tipo</span>
                <span className="font-medium text-slate-900 dark:text-white">
                  {tipoTecho?.icono} {tipoTecho?.nombre}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Condición</span>
                <span 
                  className="font-medium px-2 py-0.5 rounded"
                  style={{ backgroundColor: `${condicion?.color}20`, color: condicion?.color }}
                >
                  {condicion?.nombre}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Superficie</span>
                <span className="font-bold text-primary-600 dark:text-primary-400">
                  {formatearSuperficie(proyecto.superficie || 0)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Dimensiones</span>
                <span className="text-slate-900 dark:text-white">
                  {proyecto.dimensiones?.largo}m × {proyecto.dimensiones?.ancho}m
                </span>
              </div>
            </div>
          </Card>

          {/* Presupuesto resumen */}
          <Card className="bg-gradient-to-br from-primary-600 to-primary-800 border-0">
            <div className="text-white">
              <p className="text-sm opacity-80">Presupuesto Total</p>
              <p className="text-3xl font-bold mt-1">
                {formatearMoneda(proyecto.presupuesto?.total || 0)}
              </p>
              <div className="mt-4 pt-4 border-t border-white/20 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="opacity-70">Tiempo</p>
                  <p className="font-semibold">{proyecto.presupuesto?.diasEstimados || 0} días</p>
                </div>
                <div>
                  <p className="opacity-70">Garantía</p>
                  <p className="font-semibold">{proyecto.presupuesto?.garantiaMaxima || 0} años</p>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Columna central - Visualizaciones */}
        <div className="lg:col-span-2 space-y-6">
          {/* Vista 3D/2D */}
          <Card 
            title={vista3D ? "Vista 3D" : "Vista 2D (Planta)"}
            icon={CubeIcon}
            actions={
              <div className="flex gap-2">
                <Button
                  variant={vista3D ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() => setVista3D(true)}
                >
                  3D
                </Button>
                <Button
                  variant={!vista3D ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() => setVista3D(false)}
                >
                  2D
                </Button>
              </div>
            }
          >
            {vista3D ? (
              <div className="h-80 rounded-xl overflow-hidden bg-gradient-to-b from-sky-100 to-sky-200 dark:from-slate-800 dark:to-slate-900">
                <Canvas>
                  <PerspectiveCamera makeDefault position={[8, 6, 8]} />
                  <OrbitControls enablePan enableZoom enableRotate />
                  <ambientLight intensity={0.5} />
                  <directionalLight position={[10, 10, 5]} intensity={1} />
                  <Suspense fallback={null}>
                    <Roof3D 
                      tipo={proyecto.techo?.tipo}
                      largo={proyecto.dimensiones?.largo || 10}
                      ancho={proyecto.dimensiones?.ancho || 10}
                      condicion={proyecto.techo?.condicion}
                    />
                  </Suspense>
                </Canvas>
              </div>
            ) : (
              <div className="flex justify-center p-4">
                <Roof2D 
                  largo={proyecto.dimensiones?.largo || 10}
                  ancho={proyecto.dimensiones?.ancho || 10}
                  trabajos={proyecto.trabajosSeleccionados}
                />
              </div>
            )}
          </Card>

          {/* Mapa */}
          <Card title="Ubicación" icon={MapIcon}>
            <div className="h-64 rounded-xl overflow-hidden">
              <MapContainer
                center={[proyecto.ubicacion?.lat || 19.4326, proyecto.ubicacion?.lng || -99.1332]}
                zoom={15}
                style={{ height: '100%', width: '100%' }}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <Marker position={[proyecto.ubicacion?.lat || 19.4326, proyecto.ubicacion?.lng || -99.1332]}>
                  <Popup>
                    <strong>{proyecto.cliente?.nombre}</strong><br />
                    {proyecto.ubicacion?.direccion}
                  </Popup>
                </Marker>
              </MapContainer>
            </div>
          </Card>
        </div>
      </div>

      {/* Trabajos y detalles */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Trabajos incluidos */}
        <Card title="Trabajos Incluidos">
          <div className="space-y-3">
            {proyecto.presupuesto?.detalleTrabajos?.map((trabajo, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-4 h-4 rounded"
                    style={{ backgroundColor: trabajo.color }}
                  />
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">{trabajo.nombre}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {formatearMoneda(trabajo.precioM2)}/m² × {proyecto.superficie}m²
                    </p>
                  </div>
                </div>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {formatearMoneda(trabajo.costoFinal)}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Análisis IA */}
        <Card 
          title="Análisis IA" 
          icon={SparklesIcon}
          actions={
            <Button variant="ghost" size="sm" onClick={() => setShowChat(!showChat)} icon={ChatIcon}>
              Chat
            </Button>
          }
        >
          {showChat ? (
            <ChatIA proyecto={proyecto} />
          ) : resumenIA ? (
            <div className="space-y-4">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {resumenIA.resumen}
              </p>
              
              <div className="space-y-2">
                <h4 className="font-medium text-slate-900 dark:text-white">Puntos Clave</h4>
                {resumenIA.puntosClave.map((punto, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary-500" />
                    {punto}
                  </div>
                ))}
              </div>
              
              {resumenIA.advertencias.length > 0 && (
                <div className="p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
                  {resumenIA.advertencias.map((adv, idx) => (
                    <p key={idx} className="text-sm text-amber-700 dark:text-amber-400">{adv}</p>
                  ))}
                </div>
              )}
              
              <p className="text-sm text-slate-500 dark:text-slate-400 italic">
                {resumenIA.recomendacionFinal}
              </p>
            </div>
          ) : (
            <Loading text="Generando análisis..." />
          )}
        </Card>
      </div>

      {/* Imagen si existe */}
      {proyecto.imagen && (
        <Card title="Imagen del Techo">
          <img
            src={proyecto.imagen}
            alt="Techo"
            className="w-full max-h-96 object-cover rounded-xl"
          />
        </Card>
      )}
    </div>
  );
};

export default DetalleProyecto;
