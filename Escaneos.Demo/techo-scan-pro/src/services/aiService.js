// Servicio de IA simulada para análisis de techos (BALO - Building Analysis Logic Operator)

// Simular delay de procesamiento
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Base de conocimientos para respuestas
const CONOCIMIENTOS = {
  impermeabilizacion: {
    keywords: ['impermea', 'filtra', 'gotea', 'humedad', 'agua'],
    respuestas: [
      'Para impermeabilización recomiendo evaluar primero el estado actual del techo. Si hay grietas menores, el sistema acrílico es económico y efectivo. Para daños mayores, considera membrana de PVC o TPO.',
      'La impermeabilización acrílica tiene una vida útil de 5 años promedio. Para mayor durabilidad, el poliuretano proyectado puede durar hasta 25 años.',
      'Antes de impermeabilizar, es crucial reparar todas las grietas y asegurar un drenaje adecuado. Esto evitará problemas futuros.'
    ]
  },
  grietas: {
    keywords: ['grieta', 'fisura', 'rajadura', 'roto', 'daño'],
    respuestas: [
      'Las grietas deben sellarse antes de cualquier trabajo de impermeabilización. Utiliza sellador elastomérico para grietas menores de 5mm y mortero especial para las mayores.',
      'Detecté patrones de grietas que sugieren posible asentamiento. Recomiendo una inspección estructural antes de proceder.',
      'Para grietas activas (que siguen creciendo), es necesario usar selladores flexibles que permitan movimiento sin romperse.'
    ]
  },
  presupuesto: {
    keywords: ['precio', 'costo', 'presupuesto', 'cuanto', 'cobrar', 'pagar'],
    respuestas: [
      'El presupuesto depende del tipo de trabajo, superficie y condición actual. Un sistema acrílico básico ronda los $85/m², mientras que membranas premium pueden llegar a $200/m².',
      'Para optimizar costos, considera hacer la limpieza y preparación con personal propio. Esto puede reducir el presupuesto hasta un 15%.',
      'Incluyo siempre un 10% de contingencia en materiales para imprevistos. Es mejor sobrar que quedarse corto en plena obra.'
    ]
  },
  mantenimiento: {
    keywords: ['manteni', 'cuidar', 'durar', 'conservar', 'limpiar'],
    respuestas: [
      'El mantenimiento preventivo es clave. Recomiendo inspecciones semestrales y limpieza de hojas/escombros mensuales.',
      'Una capa de sellador cada 2-3 años puede extender la vida útil de tu impermeabilización significativamente.',
      'Los puntos críticos a revisar son: juntas, bordes, penetraciones (tubos, cables) y áreas de acumulación de agua.'
    ]
  },
  tipos_techo: {
    keywords: ['losa', 'chapa', 'teja', 'lamina', 'concreto', 'metal'],
    respuestas: [
      'Las losas de concreto son las más versátiles para impermeabilizar. Cualquier sistema funciona bien si la superficie está preparada.',
      'Para techos de lámina metálica, recomiendo selladores especiales para metal y pintura reflectiva para reducir la dilatación térmica.',
      'Los techos de teja requieren trabajo más especializado. A menudo es mejor impermeabilizar por debajo con una membrana.'
    ]
  },
  clima: {
    keywords: ['lluvia', 'sol', 'calor', 'frio', 'clima', 'temperatura'],
    respuestas: [
      'En zonas de mucha lluvia, prioriza sistemas con excelente adherencia y resistencia al agua estancada.',
      'Para climas muy calurosos, la pintura reflectiva puede reducir la temperatura interior hasta 8°C y proteger la impermeabilización.',
      'No apliques impermeabilizante si hay probabilidad de lluvia en las próximas 24-48 horas.'
    ]
  }
};

// Analizar imagen de techo (simulado)
export const analizarImagenTecho = async (imageData) => {
  await delay(2000 + Math.random() * 1500);
  
  // Simular detección de problemas
  const problemas = [];
  const recomendaciones = [];
  
  // Generar problemas aleatorios pero realistas
  const posiblesProblemas = [
    { tipo: 'grieta', descripcion: 'Grietas menores detectadas en zona central', severidad: 'media', area: 15 },
    { tipo: 'desgaste', descripcion: 'Desgaste superficial por exposición UV', severidad: 'baja', area: 40 },
    { tipo: 'acumulacion_agua', descripcion: 'Posible zona de acumulación de agua', severidad: 'alta', area: 8 },
    { tipo: 'desprendimiento', descripcion: 'Desprendimiento de recubrimiento anterior', severidad: 'media', area: 12 },
    { tipo: 'humedad', descripcion: 'Manchas de humedad detectadas', severidad: 'alta', area: 20 },
    { tipo: 'vegetacion', descripcion: 'Crecimiento de musgos/vegetación', severidad: 'baja', area: 5 }
  ];
  
  // Seleccionar 2-4 problemas aleatorios
  const numProblemas = 2 + Math.floor(Math.random() * 3);
  const seleccionados = [...posiblesProblemas]
    .sort(() => Math.random() - 0.5)
    .slice(0, numProblemas);
  
  problemas.push(...seleccionados);
  
  // Generar recomendaciones basadas en problemas
  if (seleccionados.some(p => p.tipo === 'grieta')) {
    recomendaciones.push({
      trabajo: 'sellado_grietas',
      prioridad: 'alta',
      razon: 'Necesario sellar grietas antes de impermeabilizar'
    });
  }
  
  if (seleccionados.some(p => p.tipo === 'humedad' || p.tipo === 'acumulacion_agua')) {
    recomendaciones.push({
      trabajo: 'drenaje_instalacion',
      prioridad: 'alta',
      razon: 'Mejorar drenaje para evitar acumulación'
    });
  }
  
  recomendaciones.push({
    trabajo: 'limpieza_preparacion',
    prioridad: 'media',
    razon: 'Preparación de superficie antes de cualquier trabajo'
  });
  
  if (seleccionados.some(p => p.severidad === 'alta')) {
    recomendaciones.push({
      trabajo: 'impermeabilizacion_asfaltica',
      prioridad: 'alta',
      razon: 'Sistema de alta resistencia recomendado por el estado del techo'
    });
  } else {
    recomendaciones.push({
      trabajo: 'impermeabilizacion_acrilica',
      prioridad: 'media',
      razon: 'Sistema estándar adecuado para el estado actual'
    });
  }
  
  // Calcular puntuación de condición
  const severidadTotal = seleccionados.reduce((acc, p) => {
    const pesos = { baja: 1, media: 2, alta: 3 };
    return acc + pesos[p.severidad];
  }, 0);
  
  const puntuacionCondicion = Math.max(20, 100 - (severidadTotal * 10));
  
  let condicionSugerida;
  if (puntuacionCondicion >= 80) condicionSugerida = 'bueno';
  else if (puntuacionCondicion >= 60) condicionSugerida = 'regular';
  else if (puntuacionCondicion >= 40) condicionSugerida = 'malo';
  else condicionSugerida = 'critico';
  
  return {
    exito: true,
    analisis: {
      problemas,
      recomendaciones,
      puntuacionCondicion,
      condicionSugerida,
      resumen: `Análisis completado. Se detectaron ${problemas.length} áreas de atención. Condición general: ${condicionSugerida.toUpperCase()}.`,
      confianza: 75 + Math.floor(Math.random() * 20) // 75-95%
    }
  };
};

// Chat con BALO
export const chatConBALO = async (mensaje, contexto = {}) => {
  await delay(800 + Math.random() * 700);
  
  const mensajeLower = mensaje.toLowerCase();
  
  // Buscar tema relevante
  let respuestaBase = null;
  
  for (const [tema, data] of Object.entries(CONOCIMIENTOS)) {
    if (data.keywords.some(kw => mensajeLower.includes(kw))) {
      respuestaBase = data.respuestas[Math.floor(Math.random() * data.respuestas.length)];
      break;
    }
  }
  
  // Si no encuentra tema específico, dar respuesta genérica
  if (!respuestaBase) {
    const genericas = [
      '¡Entendido! Para darte una respuesta más precisa, ¿podrías contarme más sobre el tipo de techo y los problemas que has notado?',
      'Interesante pregunta. En general, recomiendo siempre hacer una inspección visual completa antes de cualquier trabajo. ¿Has subido fotos del techo?',
      'Cada techo es único. Cuéntame más sobre las dimensiones y el estado actual para darte recomendaciones personalizadas.',
      'Como tu asistente de impermeabilización, puedo ayudarte con: análisis de daños, selección de materiales, estimación de costos y recomendaciones de mantenimiento. ¿Qué necesitas?'
    ];
    respuestaBase = genericas[Math.floor(Math.random() * genericas.length)];
  }
  
  // Agregar contexto si está disponible
  let respuestaFinal = respuestaBase;
  
  if (contexto.superficie) {
    respuestaFinal += `\n\nBasándome en los ${contexto.superficie}m² registrados, `;
    if (contexto.superficie < 50) {
      respuestaFinal += 'es un proyecto pequeño que puede completarse en 1-2 días.';
    } else if (contexto.superficie < 150) {
      respuestaFinal += 'es un proyecto mediano, calcula 3-5 días de trabajo.';
    } else {
      respuestaFinal += 'es un proyecto grande, recomiendo planificar al menos una semana.';
    }
  }
  
  if (contexto.tipoTecho) {
    const tips = {
      losa: 'Nota: Las losas de concreto retienen calor, considera agregar pintura reflectiva.',
      chapa: 'Nota: Revisa los tornillos y sellos en láminas metálicas, suelen ser puntos de filtración.',
      teja: 'Nota: No camines directamente sobre las tejas, usa tablones para distribuir el peso.'
    };
    if (tips[contexto.tipoTecho]) {
      respuestaFinal += `\n\n${tips[contexto.tipoTecho]}`;
    }
  }
  
  return {
    mensaje: respuestaFinal,
    timestamp: new Date().toISOString(),
    tipo: 'asistente'
  };
};

// Generar resumen de proyecto
export const generarResumenIA = async (proyecto) => {
  await delay(1500);
  
  const { superficie, tipoTecho, condicion, trabajos, presupuesto } = proyecto;
  
  const condicionTexto = {
    excelente: 'excelente estado',
    bueno: 'buen estado',
    regular: 'estado regular con desgaste moderado',
    malo: 'mal estado que requiere atención',
    critico: 'estado crítico que requiere intervención urgente'
  };
  
  const tipoTexto = {
    losa: 'losa de concreto',
    chapa: 'lámina metálica',
    teja: 'teja tradicional',
    fibrocemento: 'fibrocemento',
    madera: 'estructura de madera',
    membrana_existente: 'membrana preexistente'
  };
  
  return {
    resumen: `Proyecto de impermeabilización para techo de ${tipoTexto[tipoTecho] || tipoTecho} en ${condicionTexto[condicion] || condicion}. Superficie total: ${superficie}m². Se incluyen ${trabajos?.length || 0} tipos de trabajo con un presupuesto estimado de ${presupuesto?.total ? `$${presupuesto.total.toLocaleString()}` : 'pendiente de cálculo'}.`,
    
    puntosClave: [
      `Superficie a tratar: ${superficie}m²`,
      `Tiempo estimado: ${presupuesto?.diasEstimados || Math.ceil(superficie / 30)} días laborales`,
      `Garantía máxima ofrecida: ${presupuesto?.garantiaMaxima || 5} años`,
      `Factor de complejidad: ${((presupuesto?.factorDificultad || 1) * (presupuesto?.factorCondicion || 1)).toFixed(2)}x`
    ],
    
    advertencias: condicion === 'critico' || condicion === 'malo' 
      ? ['El estado del techo requiere reparaciones previas', 'Considerar inspección estructural profesional']
      : [],
    
    recomendacionFinal: superficie > 100 
      ? 'Para proyectos de esta escala, recomiendo dividir el trabajo en secciones y aplicar por etapas para asegurar calidad.'
      : 'Proyecto manejable que puede completarse en una sola fase de trabajo.'
  };
};
