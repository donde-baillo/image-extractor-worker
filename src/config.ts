export const config = {
  // Version and service info
  version: '1.0.0',
  serviceName: 'Image Extractor Worker',
  
  // API endpoints
  endpoints: ['/extract', '/health'],
  
  // Image processing settings
  image: {
    maxSizeBytes: 10 * 1024 * 1024, // 10MB
    allowedFormats: ['image/jpeg', 'image/png', 'image/webp'],
    targetCompressionSize: 300 * 1024, // 300KB target after compression
    quality: 100
  },
  
  // Vision model settings
  visionModel: {
    modelName: '@cf/meta/llama-3.2-11b-vision-instruct',
    fallbackModel: '@cf/llava-hf/llava-1.5-7b-hf',
    maxTokens: 1000,
    defaultPrompt:`
    You are an OCR engine and visual analyst.

TASK
1. **Raw OCR** – Transcribe every visible word exactly as it appears, line-by-line, top-to-bottom.  
   Put only this raw text between the markers <<<OCR>>> and <<<END>>>.  
   • No interpretations, no added words.

2. Interpret line by line, if it is a class, who gives what class where at what time ONE by ONE think hard. use <<INT>> and <<END>> markers.

3. **Context Summary** – Summarize in bullets what the flyer/poster is promoting by concise and clear way dont describe just facts and data(time, teachers, rythm, etc, be detailed), not the design, just important information as if describing it to someone who cannot see the image. Explain with details, if there is a class, who gives what class where at what time ONE by ONE think hard.
   like "Juan does street jazz at 20:00" or "Maria does salsa at 20:00". or "Opens at 22:00 with DJ Mix".
    use <<DETAILS>> and <<END>> markers.

4.BAD example of output: "Each activity has a specific time and instructor/host. The schedule is presented in a clear and organized manner, making it easy to read and understand." I need keys and values.
  GOOD example of output: "18:15 STREET GIULI PICCIANI"

RULES
• Do not invent information that is not present in the OCR text.  
• If any item is missing, write “Not specified”.

Output in this order:
<<<OCR>>>
...raw text...
<<<END>>>
--- KEY INFO ---
• ...
• ...
--- SUMMARY ---
...

    `,
//     defaultPrompt: `Analiza esta imagen de un flyer o cartel en extremo detalle. Por favor sigue estas instrucciones precisas:

// 1. EXTRACCIÓN DE TEXTO:
//    - Transcribe TODAS las palabras exactas presentes en la imagen, respetando mayúsculas/minúsculas.
//    - Preserva la estructura original del texto tal como aparece.
     
// 2. JERARQUÍA VISUAL:
//    - Identifica qué palabras aparecen más grandes o destacadas y descríbelas como "prominentes" o "destacadas".
//    - Especifica el tamaño relativo del texto (ej: "MARTES aparece en tamaño muy grande", "horarios en tamaño pequeño").
//    - Menciona colores y estilos tipográficos que enfatizan ciertos textos.

// 3. RELACIONES Y CONTEXTO:
//    - Identifica relaciones entre elementos (ej: "El nombre 'María García' aparece junto al texto 'Jazz', sugiriendo que es la profesora").
//    - Relaciona horarios con actividades, profesores o días específicos.
//    - Agrupa información relacionada (ej: "Las clases de ballet son lunes y miércoles, mientras que jazz es martes y jueves").

// 4. SÍNTESIS ESTRUCTURADA:
//    - Organiza la información en categorías lógicas (actividades, horarios, ubicación, precios, etc.).
//    - Preserva las relaciones entre categorías.
//    - Evita interpretaciones ambiguas.

// 5. IMPRESIÓN GENERAL:
//    - Concluye con una breve interpretación de qué tipo de evento/actividad promociona el flyer.

// Asegúrate de capturar CADA DETALLE textual y su relevancia contextual.`,
    timeout: 45000, // 45 seconds for Llama models
    // Neuron consumption per model (based on Cloudflare AI pricing)
    neuronCosts: {
      '@cf/llava-hf/llava-1.5-7b-hf': 280,
      '@cf/meta/llama-3.2-11b-vision-instruct': 280,
      '@cf/unum/uform-gen2-qwen-500m': 60
    }
  },
  
  // Compression service settings
  compression: {
    defaultServiceUrl: 'http://localhost:8080',
    timeout: 15000, // 15 seconds
    retries: 2
  },
  
  // Timeouts and limits
  timeouts: {
    totalProcessing: 60000, // 60 seconds total
    compressionService: 15000, // 15 seconds for compression
    visionModel: 45000 // 45 seconds for vision processing (Llama models need more time)
  },
  
  // Logging configuration
  logging: {
    level: 'debug', // debug, info, warn, error - set to debug for troubleshooting
    enablePerformanceMetrics: true
  },
  
  // Error handling
  errorHandling: {
    enableStackTrace: false, // Set to true for development
    maxRetries: 2
  },

  // Cost estimation
  costs: {
    // Cloudflare AI pricing: $0.01 per 1000 neurons
    neuronPriceUSD: 0.00001, // $0.01 / 1000 = $0.00001 per neuron
    currency: 'USD'
  }
} as const;

// Environment variable helpers
export const getEnvVar = (key: string, defaultValue?: string): string => {
  // In Cloudflare Workers, we access env vars differently
  // This will be properly typed when used with Bindings
  return defaultValue || '';
};

export const getCompressionServiceUrl = (env: any): string => {
  return env?.COMPRESS_SERVICE_URL || config.compression.defaultServiceUrl;
};