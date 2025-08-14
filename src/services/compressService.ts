import { getCompressionServiceUrl, config } from '../config.js';
import { errors } from '../utils/errorHandler.js';
import { logger } from '../utils/logger.js';

interface CompressionResponse {
  success?: boolean;
  error?: string;
  originalSize?: number;
  compressedSize?: number;
}

const getServiceUrl = (env: any) => {
  return getCompressionServiceUrl(env);
};

export async function compressImage(imageBuffer: ArrayBuffer, env?: any): Promise<ArrayBuffer> {
  const serviceUrl = getServiceUrl(env);
  
  try {
    logger.debug('Starting image compression', {
      originalSize: imageBuffer.byteLength,
      serviceUrl
    });

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), config.compression.timeout);

    const response = await fetch(serviceUrl, {
      method: 'POST',
      body: imageBuffer,
      headers: {
        'Content-Type': 'image/png',  // Use proper image content type
        'Accept': 'image/webp, application/json',
        'Content-Length': imageBuffer.byteLength.toString()
      },
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      let errorText;
      const contentType = response.headers.get('Content-Type') || '';
      
      try {
        if (contentType.includes('application/json')) {
          const errorJson = await response.json();
          errorText = errorJson.error || JSON.stringify(errorJson);
        } else {
          errorText = await response.text();
        }
      } catch {
        errorText = `HTTP ${response.status} ${response.statusText}`;
      }
      
      logger.error('Compression service error', new Error(errorText), {
        status: response.status,
        contentType,
        serviceUrl
      });
      
      throw errors.compressionFailed(
        `Compression service returned ${response.status}: ${errorText}`
      );
    }

    // Get the content type to verify we received an image
    const contentType = response.headers.get('Content-Type') || '';
    if (!contentType.includes('image/')) {
      logger.warn('Unexpected content type from compression service', {
        contentType,
        serviceUrl
      });
    }

    const compressedImage = await response.arrayBuffer();
    
    if (!compressedImage || compressedImage.byteLength === 0) {
      throw errors.compressionFailed('Compressed image is empty');
    }

    const compressionRatio = (compressedImage.byteLength / imageBuffer.byteLength * 100).toFixed(2);
    
    logger.info('Image compression completed', {
      originalSize: imageBuffer.byteLength,
      compressedSize: compressedImage.byteLength,
      compressionRatio: `${compressionRatio}%`,
      serviceUrl
    });

    return compressedImage;
    
  } catch (error) {
    if (error.name === 'AbortError') {
      logger.error('Image compression timed out', error as Error, {
        timeout: config.compression.timeout,
        serviceUrl
      });
      throw errors.compressionFailed(`Compression service timeout after ${config.compression.timeout}ms`);
    }
    
    if (error instanceof Error && error.message.includes('fetch')) {
      logger.error('Failed to connect to compression service', error, { serviceUrl });
      throw errors.serviceUnavailable('Compression', `Cannot connect to service at ${serviceUrl}`);
    }
    
    logger.error('Image compression failed', error as Error, { serviceUrl });
    
    // Re-throw if it's already an AppError
    if (error.constructor.name === 'AppError') {
      throw error;
    }
    
    throw errors.compressionFailed(
      `Failed to compress image: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}
