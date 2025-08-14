import { ApiError, ErrorCodes } from '../types/index.js';
import { config } from '../config.js';

export class AppError extends Error {
  public readonly code: ErrorCodes;
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly details?: string;

  constructor(
    message: string,
    code: ErrorCodes,
    statusCode: number = 500,
    details?: string,
    isOperational: boolean = true
  ) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.details = details;

    Error.captureStackTrace(this, this.constructor);
  }
}

export const createError = (
  code: ErrorCodes,
  message: string,
  statusCode: number = 500,
  details?: string
): AppError => {
  return new AppError(message, code, statusCode, details);
};

export const handleError = (error: unknown): ApiError => {
  console.error('Error occurred:', error);

  if (error instanceof AppError) {
    return {
      code: error.code,
      message: error.message,
      details: config.errorHandling.enableStackTrace ? error.stack : error.details
    };
  }

  if (error instanceof Error) {
    return {
      code: ErrorCodes.INTERNAL_ERROR,
      message: 'An internal error occurred',
      details: config.errorHandling.enableStackTrace ? error.stack : error.message
    };
  }

  return {
    code: ErrorCodes.INTERNAL_ERROR,
    message: 'An unknown error occurred',
    details: String(error)
  };
};

export const isOperationalError = (error: unknown): boolean => {
  if (error instanceof AppError) {
    return error.isOperational;
  }
  return false;
};

// Predefined error creators for common scenarios
export const errors = {
  invalidImage: (details?: string) =>
    createError(ErrorCodes.INVALID_IMAGE, 'Invalid or unsupported image format', 400, details),
  
  processingFailed: (details?: string) =>
    createError(ErrorCodes.PROCESSING_FAILED, 'Image processing failed', 500, details),
  
  compressionFailed: (details?: string) =>
    createError(ErrorCodes.COMPRESSION_FAILED, 'Image compression failed', 500, details),
  
  visionModelFailed: (details?: string) =>
    createError(ErrorCodes.VISION_MODEL_FAILED, 'Vision model processing failed', 500, details),
  
  serviceUnavailable: (service: string, details?: string) =>
    createError(ErrorCodes.SERVICE_UNAVAILABLE, `${service} service is unavailable`, 503, details)
};