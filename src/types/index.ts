export interface CloudflareAI {
  run: (model: string, options: any) => Promise<any>;
}

export interface Bindings {
  AI: CloudflareAI;
  COMPRESS_SERVICE_URL?: string;
}

export interface ImageProcessingOptions {
  maxSize?: number;
  quality?: number;
  format?: 'webp' | 'jpeg' | 'png';
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: ApiError;
  metadata?: ProcessingMetadata;
}

export interface ApiError {
  code: string;
  message: string;
  details?: string;
}

export interface ProcessingMetadata {
  originalSize: number;
  processedSize: number;
  compressionRatio: number;
  processingTime: number;
  format: string;
  neuronsUsed?: number;
  estimatedCost?: number;
  modelUsed?: string;
  originalFilename?: string;
  enhanced?: boolean;
  enhancementApplied?: string;
  originalImageSize?: number;
  enhancedImageSize?: number;
}

export interface HealthResponse {
  status: string;
  version: string;
  endpoints: string[];
  uptime: number;
}

export interface ExtractResponse {
  success: boolean;
  description: string;
  metadata: ProcessingMetadata;
}

export interface VisionModelResponse {
  response?: string;
  result?: string;
  text?: string;
  content?: string;
  description?: string;
  success?: boolean;
  [key: string]: any; // Allow additional properties
}

export enum ErrorCodes {
  INVALID_IMAGE = 'INVALID_IMAGE',
  PROCESSING_FAILED = 'PROCESSING_FAILED',
  COMPRESSION_FAILED = 'COMPRESSION_FAILED',
  VISION_MODEL_FAILED = 'VISION_MODEL_FAILED',
  SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE',
  INTERNAL_ERROR = 'INTERNAL_ERROR'
}