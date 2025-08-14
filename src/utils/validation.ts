import { config } from '../config.js';
import { ImageProcessingOptions } from '../types/index.js';
import { errors } from './errorHandler.js';

export const validateImageBuffer = (buffer: ArrayBuffer): void => {
  if (!buffer || buffer.byteLength === 0) {
    throw errors.invalidImage('No image data provided');
  }

  if (buffer.byteLength > config.image.maxSizeBytes) {
    throw errors.invalidImage(
      `Image size (${buffer.byteLength} bytes) exceeds maximum allowed size (${config.image.maxSizeBytes} bytes)`
    );
  }
};

export const detectImageFormat = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer.slice(0, 12));
  
  // Check for JPEG
  if (bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF) {
    return 'image/jpeg';
  }
  
  // Check for PNG
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47) {
    return 'image/png';
  }
  
  // Check for WebP
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) {
    return 'image/webp';
  }
  
  // Check for GIF
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) {
    return 'image/gif';
  }
  
  return 'unknown';
};

export const validateImageFormat = (buffer: ArrayBuffer): string => {
  const format = detectImageFormat(buffer);
  
  if (format === 'unknown') {
    throw errors.invalidImage('Unsupported image format. Only JPEG, PNG, and WebP are supported.');
  }
  
  if (!config.image.allowedFormats.includes(format)) {
    throw errors.invalidImage(`Image format ${format} is not allowed`);
  }
  
  return format;
};

export const validateProcessingOptions = (options: ImageProcessingOptions): ImageProcessingOptions => {
  const validated: ImageProcessingOptions = {
    maxSize: options.maxSize || config.image.targetCompressionSize,
    quality: options.quality || config.image.quality,
    format: options.format || 'webp'
  };

  if (validated.quality && (validated.quality < 1 || validated.quality > 100)) {
    throw errors.invalidImage('Quality must be between 1 and 100');
  }

  if (validated.maxSize && validated.maxSize < 1024) {
    throw errors.invalidImage('Maximum size must be at least 1024 bytes');
  }

  return validated;
};

export const sanitizeInput = (input: string): string => {
  // Basic input sanitization
  return input.replace(/[<>\"'&]/g, '');
};

export const isValidUrl = (url: string): boolean => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

export const validateContentType = (contentType: string | null): void => {
  if (!contentType) {
    throw errors.invalidImage('Content-Type header is required');
  }

  const normalizedType = contentType.split(';')[0].trim().toLowerCase();
  
  if (!config.image.allowedFormats.some(format => 
    normalizedType === format || normalizedType === 'application/octet-stream'
  )) {
    throw errors.invalidImage(`Content-Type ${normalizedType} is not supported`);
  }
};