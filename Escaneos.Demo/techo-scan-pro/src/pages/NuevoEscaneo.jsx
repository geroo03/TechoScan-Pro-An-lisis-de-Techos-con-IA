import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Card, Button, Input, Select, Stepper, Loading } from '../components';
import { 
  CATALOGO_TRABAJOS, 
  TIPOS_TECHO, 
  CONDICIONES_TECHO, 
  calcularPresupuesto,
  formatearMoneda,
  formatearSuperficie
} from '../services/calculations';
import { analizarImagenTecho, chatConBALO } from '../services/aiService';

// Iconos inline
const CameraIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const UploadIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
  </svg>
);

const CheckIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
  </svg>
);

const ArrowLeftIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
  </svg>
);

const ArrowRightIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
  </svg>
);

const SparklesIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
  </svg>
);

const STEPS = [
  { id: 'escaneo', title: 'Escaneo', subtitle: 'Imagen del techo' },
  { id: 'datos', title: 'Datos', subtitle: 'Información del techo' },
  { id: 'trabajos', title: 'Trabajos', subtitle: 'Seleccionar servicios' },
  { id: 'calculo', title: 'Cálculo', subtitle: 'Presupuesto' },
  { id: 'resumen', title: 'Resumen', subtitle: 'Confirmar' }
];

const NuevoEscaneo = () => {
  const navigate = useNavigate();
  const { agregarProyecto, configuracion, showToast } = useApp();
  const fileInputRef = useRef(null);
  const canvasRef = useRef(null);
  
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [analizando, setAnalizando] = useState(false);
  
  // Datos del formulario
  const [formData, setFormData] = useState({
    // Paso 1: Escaneo
    imagen: null,
    imagenPreview: null,
    analisisIA: null,
    
    // Paso 2: Datos del techo
    cliente: { nombre: '', telefono: '', email: '' },
    ubicacion: { direccion: '', ciudad: '', codigoPostal: '', lat: 19.4326, lng: -99.1332 },
    techo: { tipo: 'losa', condicion: 'bueno' },
    superficie: 100,
    dimensiones: { largo: 10, ancho: 10 },
    
    // Paso 3: Trabajos
    trabajosSeleccionados: [],
    
    // Paso 4: Cálculo
    presupuesto: null
  });

  // Calcular presupuesto cuando cambian los datos relevantes
  useEffect(() => {
    if (formData.trabajosSeleccionados.length > 0 && formData.superficie > 0) {
      const presupuesto = calcularPresupuesto({
        superficie: formData.superficie,
        tipoTecho: formData.techo.tipo,
        condicion: formData.techo.condicion,
        trabajosSeleccionados: formData.trabajosSeleccionados,
        config: configuracion
      });
      setFormData(prev => ({ ...prev, presupuesto }));
    }
  }, [formData.trabajosSeleccionados, formData.superficie, formData.techo, configuracion]);

  // Manejar subida de imagen
  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({
          ...prev,
          imagen: file,
          imagenPreview: reader.result
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  // Analizar imagen con IA
  const handleAnalizarIA = async () => {
    if (!formData.imagenPreview) {
      showToast('Primero sube una imagen del techo', 'warning');
      return;
    }
    
    setAnalizando(true);
    try {
      const resultado = await analizarImagenTecho(formData.imagenPreview);
      if (resultado.exito) {
        setFormData(prev => ({
          ...prev,
          analisisIA: resultado.analisis,
          techo: { ...prev.techo, condicion: resultado.analisis.condicionSugerida }
        }));
        showToast('Análisis completado', 'success');
      }
    } catch (error) {
      showToast('Error al analizar imagen', 'error');
    } finally {
      setAnalizando(false);
    }
  };

  // Toggle trabajo seleccionado
  const toggleTrabajo = (trabajoId) => {
    setFormData(prev => {
      const existe = prev.trabajosSeleccionados.includes(trabajoId);
      return {
        ...prev,
        trabajosSeleccionados: existe
          ? prev.trabajosSeleccionados.filter(id => id !== trabajoId)
          : [...prev.trabajosSeleccionados, trabajoId]
      };
    });
  };

  // Navegar entre pasos
  const nextStep = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  // Guardar proyecto
  const handleGuardar = async () => {
    setLoading(true);
    try {
      const proyecto = agregarProyecto({
        ...formData,
        imagen: formData.imagenPreview // Guardar como base64
      });
      showToast('Proyecto guardado exitosamente', 'success');
      navigate(`/proyectos/${proyecto.id}`);
    } catch (error) {
      showToast('Error al guardar proyecto', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Validar paso actual
  const canProceed = () => {
    switch (currentStep) {
      case 0: return true; // Imagen opcional
      case 1: return formData.cliente.nombre && formData.ubicacion.direccion && formData.superficie > 0;
      case 2: return formData.trabajosSeleccionados.length > 0;
      case 3: return formData.presupuesto !== null;
      case 4: return true;
      default: return true;
    }
  };

  // Renderizar contenido según paso
  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return <StepEscaneo 
          formData={formData} 
          setFormData={setFormData}
          fileInputRef={fileInputRef}
          handleImageUpload={handleImageUpload}
          handleAnalizarIA={handleAnalizarIA}
          analizando={analizando}
        />;
      case 1:
        return <StepDatos formData={formData} setFormData={setFormData} />;
      case 2:
        return <StepTrabajos formData={formData} toggleTrabajo={toggleTrabajo} />;
      case 3:
        return <StepCalculo formData={formData} />;
      case 4:
        return <StepResumen formData={formData} />;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white">
          Nuevo Escaneo
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">
          Crea un nuevo proyecto de impermeabilización
        </p>
      </div>

      {/* Stepper */}
      <Card padding="lg">
        <Stepper 
          steps={STEPS} 
          currentStep={currentStep} 
          onStepClick={(step) => step <= currentStep && setCurrentStep(step)}
        />
      </Card>

      {/* Contenido del paso */}
      <div className="min-h-[400px]">
        {renderStepContent()}
      </div>

      {/* Navegación */}
      <Card padding="md">
        <div className="flex justify-between">
          <Button
            variant="secondary"
            onClick={prevStep}
            disabled={currentStep === 0}
            icon={ArrowLeftIcon}
          >
            Anterior
          </Button>
          
          {currentStep < STEPS.length - 1 ? (
            <Button
              onClick={nextStep}
              disabled={!canProceed()}
              icon={ArrowRightIcon}
              iconPosition="right"
            >
              Siguiente
            </Button>
          ) : (
            <Button
              onClick={handleGuardar}
              loading={loading}
              icon={CheckIcon}
              variant="success"
            >
              Guardar Proyecto
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
};

// Icono de video
const VideoIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
  </svg>
);

// Icono de detener
const StopIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
  </svg>
);

// Paso 1: Escaneo de imagen
const StepEscaneo = ({ formData, setFormData, fileInputRef, handleImageUpload, handleAnalizarIA, analizando }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [modoCaptura, setModoCaptura] = useState('upload'); // 'upload' | 'camera'
  const [camaraActiva, setCamaraActiva] = useState(false);
  const [stream, setStream] = useState(null);
  const [escaneando, setEscaneando] = useState(false);

  // Iniciar cámara
  const iniciarCamara = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: 'environment', // Cámara trasera preferida
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        }
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        await videoRef.current.play();
      }
      setStream(mediaStream);
      setCamaraActiva(true);
    } catch (error) {
      console.error('Error al acceder a la cámara:', error);
      alert('No se pudo acceder a la cámara. Verifica los permisos.');
    }
  };

  // Detener cámara
  const detenerCamara = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCamaraActiva(false);
  };

  // Capturar foto
  const capturarFoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0);
    
    const imagenBase64 = canvas.toDataURL('image/jpeg', 0.9);
    
    setFormData(prev => ({
      ...prev,
      imagenPreview: imagenBase64,
      imagen: imagenBase64
    }));
    
    detenerCamara();
    setModoCaptura('upload');
  };

  // Simular escaneo en tiempo real
  const iniciarEscaneoTiempoReal = async () => {
    setEscaneando(true);
    
    // Simular animación de escaneo por 3 segundos
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Capturar y analizar
    capturarFoto();
    setEscaneando(false);
  };

  // Limpiar al desmontar
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Upload de imagen o Cámara */}
      <Card title="Imagen del Techo" icon={CameraIcon}>
        <div className="space-y-4">
          {/* Selector de modo */}
          <div className="flex bg-slate-100 dark:bg-slate-700 rounded-xl p-1">
            <button
              onClick={() => { setModoCaptura('upload'); detenerCamara(); }}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-sm font-medium transition-all ${
                modoCaptura === 'upload'
                  ? 'bg-white dark:bg-slate-600 text-primary-600 dark:text-primary-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <UploadIcon className="w-4 h-4" />
              Subir Imagen
            </button>
            <button
              onClick={() => setModoCaptura('camera')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-sm font-medium transition-all ${
                modoCaptura === 'camera'
                  ? 'bg-white dark:bg-slate-600 text-primary-600 dark:text-primary-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <VideoIcon className="w-4 h-4" />
              Cámara en Vivo
            </button>
          </div>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageUpload}
            accept="image/*"
            className="hidden"
          />
          
          {/* Canvas oculto para captura */}
          <canvas ref={canvasRef} className="hidden" />
          
          {/* Modo Upload */}
          {modoCaptura === 'upload' && (
            <>
              {formData.imagenPreview ? (
                <div className="relative">
                  <img
                    src={formData.imagenPreview}
                    alt="Techo"
                    className="w-full h-64 object-cover rounded-xl"
                  />
                  <button
                    onClick={() => setFormData(prev => ({ ...prev, imagen: null, imagenPreview: null, analisisIA: null }))}
                    className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl p-8 text-center cursor-pointer hover:border-primary-500 hover:bg-primary-50/50 dark:hover:bg-primary-900/10 transition-colors"
                >
                  <UploadIcon className="w-12 h-12 mx-auto text-slate-400 mb-4" />
                  <p className="text-slate-600 dark:text-slate-300 font-medium">
                    Haz clic para subir una imagen
                  </p>
                  <p className="text-sm text-slate-400 mt-1">
                    JPG, PNG hasta 10MB
                  </p>
                </div>
              )}
              
              <div className="flex gap-3">
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={() => fileInputRef.current?.click()}
                  icon={UploadIcon}
                >
                  Subir Imagen
                </Button>
                <Button
                  variant="primary"
                  fullWidth
                  onClick={handleAnalizarIA}
                  loading={analizando}
                  disabled={!formData.imagenPreview}
                  icon={SparklesIcon}
                >
                  Analizar con IA
                </Button>
              </div>
            </>
          )}

          {/* Modo Cámara */}
          {modoCaptura === 'camera' && (
            <>
              <div className="relative">
                {camaraActiva ? (
                  <div className="relative">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-64 object-cover rounded-xl bg-black"
                    />
                    
                    {/* Overlay de escaneo */}
                    {escaneando && (
                      <div className="absolute inset-0 bg-black/30 rounded-xl flex items-center justify-center">
                        <div className="text-center text-white">
                          <div className="w-full h-1 bg-primary-500 absolute left-0 animate-scan opacity-70" />
                          <SparklesIcon className="w-12 h-12 mx-auto mb-2 animate-pulse" />
                          <p className="font-medium">Escaneando techo...</p>
                          <p className="text-sm opacity-80">Detectando superficie y daños</p>
                        </div>
                      </div>
                    )}
                    
                    {/* Grid de ayuda */}
                    {!escaneando && (
                      <div className="absolute inset-4 border-2 border-white/30 rounded-lg pointer-events-none">
                        <div className="absolute top-0 left-1/3 w-px h-full bg-white/20" />
                        <div className="absolute top-0 left-2/3 w-px h-full bg-white/20" />
                        <div className="absolute left-0 top-1/3 w-full h-px bg-white/20" />
                        <div className="absolute left-0 top-2/3 w-full h-px bg-white/20" />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="h-64 bg-slate-900 rounded-xl flex flex-col items-center justify-center text-center p-6">
                    <VideoIcon className="w-16 h-16 text-slate-600 mb-4" />
                    <p className="text-slate-400 font-medium mb-2">Cámara no activa</p>
                    <p className="text-sm text-slate-500">
                      Haz clic en "Iniciar Cámara" para capturar una imagen en tiempo real
                    </p>
                  </div>
                )}
              </div>
              
              <div className="flex gap-3">
                {!camaraActiva ? (
                  <Button
                    variant="primary"
                    fullWidth
                    onClick={iniciarCamara}
                    icon={VideoIcon}
                  >
                    Iniciar Cámara
                  </Button>
                ) : (
                  <>
                    <Button
                      variant="secondary"
                      onClick={detenerCamara}
                      icon={StopIcon}
                    >
                      Detener
                    </Button>
                    <Button
                      variant="secondary"
                      fullWidth
                      onClick={capturarFoto}
                      icon={CameraIcon}
                    >
                      Capturar Foto
                    </Button>
                    <Button
                      variant="primary"
                      fullWidth
                      onClick={iniciarEscaneoTiempoReal}
                      loading={escaneando}
                      icon={SparklesIcon}
                    >
                      Escanear con IA
                    </Button>
                  </>
                )}
              </div>
              
              {camaraActiva && (
                <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
                  Apunta la cámara al techo. Usa "Escanear con IA" para análisis automático en tiempo real.
                </p>
              )}
            </>
          )}
        </div>
      </Card>

      {/* Resultados del análisis */}
      <Card title="Análisis de IA" icon={SparklesIcon}>
        {analizando ? (
          <Loading text="Analizando imagen..." />
        ) : formData.analisisIA ? (
          <div className="space-y-4">
            {/* Resumen */}
            <div className="p-4 bg-primary-50 dark:bg-primary-900/20 rounded-xl">
              <div className="flex items-center gap-2 mb-2">
                <SparklesIcon className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                <span className="font-semibold text-primary-600 dark:text-primary-400">
                  Confianza: {formData.analisisIA.confianza}%
                </span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {formData.analisisIA.resumen}
              </p>
            </div>
            
            {/* Problemas detectados */}
            <div>
              <h4 className="font-medium text-slate-900 dark:text-white mb-2">
                Problemas Detectados ({formData.analisisIA.problemas.length})
              </h4>
              <div className="space-y-2">
                {formData.analisisIA.problemas.map((problema, idx) => (
                  <div key={idx} className="flex items-start gap-3 p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                    <span className={`px-2 py-0.5 text-xs font-medium rounded ${
                      problema.severidad === 'alta' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                      problema.severidad === 'media' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' :
                      'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                    }`}>
                      {problema.severidad}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">{problema.descripcion}</p>
                      <p className="text-xs text-slate-500">Área afectada: ~{problema.area}%</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Recomendaciones */}
            <div>
              <h4 className="font-medium text-slate-900 dark:text-white mb-2">Recomendaciones</h4>
              <div className="space-y-2">
                {formData.analisisIA.recomendaciones.map((rec, idx) => {
                  const trabajo = CATALOGO_TRABAJOS.find(t => t.id === rec.trabajo);
                  return (
                    <div key={idx} className="flex items-center gap-2 text-sm">
                      <span className={`w-2 h-2 rounded-full ${
                        rec.prioridad === 'alta' ? 'bg-red-500' : 'bg-amber-500'
                      }`} />
                      <span className="text-slate-600 dark:text-slate-300">
                        {trabajo?.nombre || rec.trabajo}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-8">
            <SparklesIcon className="w-16 h-16 mx-auto text-slate-300 dark:text-slate-600 mb-4" />
            <p className="text-slate-500 dark:text-slate-400">
              Sube una imagen y haz clic en "Analizar con IA" para detectar problemas automáticamente
            </p>
          </div>
        )}
      </Card>
    </div>
  );
};

// Paso 2: Datos del techo
const StepDatos = ({ formData, setFormData }) => {
  const handleClienteChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      cliente: { ...prev.cliente, [field]: value }
    }));
  };

  const handleUbicacionChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      ubicacion: { ...prev.ubicacion, [field]: value }
    }));
  };

  const handleTechoChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      techo: { ...prev.techo, [field]: value }
    }));
  };

  const handleDimensionChange = (field, value) => {
    const newDimensiones = { ...formData.dimensiones, [field]: Number(value) };
    const superficie = newDimensiones.largo * newDimensiones.ancho;
    setFormData(prev => ({
      ...prev,
      dimensiones: newDimensiones,
      superficie
    }));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Datos del cliente */}
      <Card title="Datos del Cliente">
        <div className="space-y-4">
          <Input
            label="Nombre del Cliente"
            value={formData.cliente.nombre}
            onChange={(e) => handleClienteChange('nombre', e.target.value)}
            placeholder="Nombre completo"
            required
          />
          <Input
            label="Teléfono"
            value={formData.cliente.telefono}
            onChange={(e) => handleClienteChange('telefono', e.target.value)}
            placeholder="+52 555 123 4567"
          />
          <Input
            label="Email"
            type="email"
            value={formData.cliente.email}
            onChange={(e) => handleClienteChange('email', e.target.value)}
            placeholder="cliente@email.com"
          />
        </div>
      </Card>

      {/* Ubicación */}
      <Card title="Ubicación">
        <div className="space-y-4">
          <Input
            label="Dirección"
            value={formData.ubicacion.direccion}
            onChange={(e) => handleUbicacionChange('direccion', e.target.value)}
            placeholder="Calle, número, colonia"
            required
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Ciudad"
              value={formData.ubicacion.ciudad}
              onChange={(e) => handleUbicacionChange('ciudad', e.target.value)}
              placeholder="Ciudad"
            />
            <Input
              label="Código Postal"
              value={formData.ubicacion.codigoPostal}
              onChange={(e) => handleUbicacionChange('codigoPostal', e.target.value)}
              placeholder="12345"
            />
          </div>
        </div>
      </Card>

      {/* Características del techo */}
      <Card title="Características del Techo">
        <div className="space-y-4">
          <Select
            label="Tipo de Techo"
            value={formData.techo.tipo}
            onChange={(e) => handleTechoChange('tipo', e.target.value)}
            options={TIPOS_TECHO.map(t => ({ value: t.id, label: `${t.icono} ${t.nombre}` }))}
          />
          <Select
            label="Condición Actual"
            value={formData.techo.condicion}
            onChange={(e) => handleTechoChange('condicion', e.target.value)}
            options={CONDICIONES_TECHO.map(c => ({ value: c.id, label: `${c.nombre} - ${c.descripcion}` }))}
          />
          
          {formData.analisisIA && (
            <div className="p-3 bg-primary-50 dark:bg-primary-900/20 rounded-lg text-sm">
              <span className="text-primary-600 dark:text-primary-400">
                La IA sugiere: Condición "{CONDICIONES_TECHO.find(c => c.id === formData.analisisIA.condicionSugerida)?.nombre}"
              </span>
            </div>
          )}
        </div>
      </Card>

      {/* Dimensiones */}
      <Card title="Dimensiones">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Largo (metros)"
              type="number"
              value={formData.dimensiones.largo}
              onChange={(e) => handleDimensionChange('largo', e.target.value)}
              min="1"
            />
            <Input
              label="Ancho (metros)"
              type="number"
              value={formData.dimensiones.ancho}
              onChange={(e) => handleDimensionChange('ancho', e.target.value)}
              min="1"
            />
          </div>
          
          <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-300">Superficie Total:</span>
              <span className="text-2xl font-bold text-primary-600 dark:text-primary-400">
                {formatearSuperficie(formData.superficie)}
              </span>
            </div>
          </div>
          
          {/* Mini visual 2D */}
          <div className="aspect-video bg-slate-100 dark:bg-slate-700 rounded-xl flex items-center justify-center relative overflow-hidden">
            <div 
              className="bg-primary-200 dark:bg-primary-800 border-2 border-primary-500 rounded"
              style={{
                width: `${Math.min(80, formData.dimensiones.largo * 5)}%`,
                height: `${Math.min(80, formData.dimensiones.ancho * 5)}%`,
                minWidth: '40px',
                minHeight: '40px'
              }}
            >
              <div className="w-full h-full flex items-center justify-center text-xs text-primary-700 dark:text-primary-300 font-medium">
                {formData.dimensiones.largo}m x {formData.dimensiones.ancho}m
              </div>
            </div>
            <div className="absolute bottom-2 left-2 text-xs text-slate-400">Vista superior</div>
          </div>
        </div>
      </Card>
    </div>
  );
};

// Paso 3: Selección de trabajos
const StepTrabajos = ({ formData, toggleTrabajo }) => {
  return (
    <Card title="Seleccionar Trabajos" subtitle="Elige los servicios a incluir en el presupuesto">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {CATALOGO_TRABAJOS.map((trabajo) => {
          const isSelected = formData.trabajosSeleccionados.includes(trabajo.id);
          const isRecommended = formData.analisisIA?.recomendaciones.some(r => r.trabajo === trabajo.id);
          
          return (
            <div
              key={trabajo.id}
              onClick={() => toggleTrabajo(trabajo.id)}
              className={`
                relative p-4 rounded-xl border-2 cursor-pointer transition-all
                ${isSelected 
                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20' 
                  : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                }
              `}
            >
              {isRecommended && (
                <span className="absolute -top-2 -right-2 px-2 py-0.5 bg-amber-500 text-white text-xs font-medium rounded-full">
                  Recomendado
                </span>
              )}
              
              <div className="flex items-start gap-3">
                <div 
                  className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: `${trabajo.color}20` }}
                >
                  <div 
                    className="w-4 h-4 rounded"
                    style={{ backgroundColor: trabajo.color }}
                  />
                </div>
                
                <div className="flex-1 min-w-0">
                  <h4 className="font-medium text-slate-900 dark:text-white">
                    {trabajo.nombre}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                    {trabajo.descripcion}
                  </p>
                  <p className="text-sm font-semibold text-primary-600 dark:text-primary-400 mt-2">
                    {formatearMoneda(trabajo.precioM2)}/m²
                  </p>
                </div>
                
                <div className={`
                  w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0
                  ${isSelected 
                    ? 'border-primary-500 bg-primary-500' 
                    : 'border-slate-300 dark:border-slate-600'
                  }
                `}>
                  {isSelected && <CheckIcon className="w-4 h-4 text-white" />}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      
      {formData.trabajosSeleccionados.length > 0 && (
        <div className="mt-6 p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
          <div className="flex items-center justify-between">
            <span className="text-slate-600 dark:text-slate-300">
              Trabajos seleccionados:
            </span>
            <span className="font-semibold text-slate-900 dark:text-white">
              {formData.trabajosSeleccionados.length} de {CATALOGO_TRABAJOS.length}
            </span>
          </div>
        </div>
      )}
    </Card>
  );
};

// Paso 4: Cálculo de presupuesto
const StepCalculo = ({ formData }) => {
  if (!formData.presupuesto) {
    return (
      <Card padding="lg">
        <div className="text-center py-12">
          <Loading text="Calculando presupuesto..." />
        </div>
      </Card>
    );
  }

  const { presupuesto } = formData;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Desglose de trabajos */}
      <Card title="Desglose de Trabajos" className="lg:col-span-2">
        <div className="space-y-3">
          {presupuesto.detalleTrabajos.map((trabajo, idx) => (
            <div 
              key={idx}
              className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700/50 rounded-xl"
            >
              <div className="flex items-center gap-3">
                <div 
                  className="w-3 h-3 rounded"
                  style={{ backgroundColor: trabajo.color }}
                />
                <div>
                  <p className="font-medium text-slate-900 dark:text-white">{trabajo.nombre}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatearMoneda(trabajo.precioM2)}/m² × {formData.superficie}m²
                    {trabajo.cantidadMaterial && ` • ${trabajo.cantidadMaterial} unidades`}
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

      {/* Resumen financiero */}
      <Card title="Resumen">
        <div className="space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-slate-500 dark:text-slate-400">Subtotal Trabajos</span>
            <span className="text-slate-900 dark:text-white">{formatearMoneda(presupuesto.subtotalTrabajos)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-500 dark:text-slate-400">Mano de Obra</span>
            <span className="text-slate-900 dark:text-white">{formatearMoneda(presupuesto.costoManoObra)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-500 dark:text-slate-400">Subtotal</span>
            <span className="text-slate-900 dark:text-white">{formatearMoneda(presupuesto.subtotal)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-500 dark:text-slate-400">Margen ({presupuesto.margen.porcentaje}%)</span>
            <span className="text-slate-900 dark:text-white">{formatearMoneda(presupuesto.margen.monto)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-500 dark:text-slate-400">IVA ({presupuesto.iva.porcentaje}%)</span>
            <span className="text-slate-900 dark:text-white">{formatearMoneda(presupuesto.iva.monto)}</span>
          </div>
          
          <div className="border-t border-slate-200 dark:border-slate-700 pt-3 mt-3">
            <div className="flex justify-between">
              <span className="font-semibold text-slate-900 dark:text-white">Total</span>
              <span className="text-xl font-bold text-primary-600 dark:text-primary-400">
                {formatearMoneda(presupuesto.total)}
              </span>
            </div>
          </div>
          
          <div className="pt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Tiempo estimado</span>
              <span className="font-medium text-slate-900 dark:text-white">{presupuesto.diasEstimados} días</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Garantía máxima</span>
              <span className="font-medium text-slate-900 dark:text-white">{presupuesto.garantiaMaxima} años</span>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

// Paso 5: Resumen final
const StepResumen = ({ formData }) => {
  const tipoTecho = TIPOS_TECHO.find(t => t.id === formData.techo.tipo);
  const condicion = CONDICIONES_TECHO.find(c => c.id === formData.techo.condicion);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Datos del proyecto */}
      <Card title="Datos del Proyecto">
        <div className="space-y-4">
          <div>
            <h4 className="text-sm font-medium text-slate-500 dark:text-slate-400">Cliente</h4>
            <p className="text-lg font-semibold text-slate-900 dark:text-white">{formData.cliente.nombre || 'Sin nombre'}</p>
            {formData.cliente.telefono && <p className="text-sm text-slate-600 dark:text-slate-300">{formData.cliente.telefono}</p>}
            {formData.cliente.email && <p className="text-sm text-slate-600 dark:text-slate-300">{formData.cliente.email}</p>}
          </div>
          
          <div>
            <h4 className="text-sm font-medium text-slate-500 dark:text-slate-400">Ubicación</h4>
            <p className="text-slate-900 dark:text-white">{formData.ubicacion.direccion || 'Sin dirección'}</p>
            {formData.ubicacion.ciudad && <p className="text-sm text-slate-600 dark:text-slate-300">{formData.ubicacion.ciudad}, CP {formData.ubicacion.codigoPostal}</p>}
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h4 className="text-sm font-medium text-slate-500 dark:text-slate-400">Tipo de Techo</h4>
              <p className="text-slate-900 dark:text-white">{tipoTecho?.icono} {tipoTecho?.nombre}</p>
            </div>
            <div>
              <h4 className="text-sm font-medium text-slate-500 dark:text-slate-400">Condición</h4>
              <span className={`inline-block px-2 py-0.5 rounded text-sm font-medium`} style={{ backgroundColor: `${condicion?.color}20`, color: condicion?.color }}>
                {condicion?.nombre}
              </span>
            </div>
          </div>
          
          <div>
            <h4 className="text-sm font-medium text-slate-500 dark:text-slate-400">Superficie</h4>
            <p className="text-2xl font-bold text-primary-600 dark:text-primary-400">
              {formatearSuperficie(formData.superficie)}
            </p>
          </div>
        </div>
      </Card>

      {/* Trabajos y presupuesto */}
      <Card title="Trabajos y Presupuesto">
        <div className="space-y-4">
          <div>
            <h4 className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-2">
              Trabajos Seleccionados ({formData.trabajosSeleccionados.length})
            </h4>
            <div className="flex flex-wrap gap-2">
              {formData.trabajosSeleccionados.map(id => {
                const trabajo = CATALOGO_TRABAJOS.find(t => t.id === id);
                return trabajo ? (
                  <span 
                    key={id}
                    className="px-2 py-1 text-sm rounded-lg"
                    style={{ backgroundColor: `${trabajo.color}20`, color: trabajo.color }}
                  >
                    {trabajo.nombre}
                  </span>
                ) : null;
              })}
            </div>
          </div>
          
          {formData.presupuesto && (
            <>
              <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                <div className="flex justify-between mb-2">
                  <span className="text-slate-600 dark:text-slate-300">Tiempo estimado</span>
                  <span className="font-medium text-slate-900 dark:text-white">{formData.presupuesto.diasEstimados} días</span>
                </div>
                <div className="flex justify-between mb-2">
                  <span className="text-slate-600 dark:text-slate-300">Garantía</span>
                  <span className="font-medium text-slate-900 dark:text-white">{formData.presupuesto.garantiaMaxima} años</span>
                </div>
              </div>
              
              <div className="p-4 bg-gradient-to-r from-primary-500 to-primary-700 rounded-xl text-white">
                <p className="text-sm opacity-80">Presupuesto Total</p>
                <p className="text-3xl font-bold">{formatearMoneda(formData.presupuesto.total)}</p>
                <p className="text-sm opacity-80 mt-1">IVA incluido</p>
              </div>
            </>
          )}
        </div>
      </Card>

      {/* Imagen si existe */}
      {formData.imagenPreview && (
        <Card title="Imagen del Techo" className="lg:col-span-2">
          <img
            src={formData.imagenPreview}
            alt="Techo"
            className="w-full max-h-64 object-cover rounded-xl"
          />
        </Card>
      )}
    </div>
  );
};

export default NuevoEscaneo;
