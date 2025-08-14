import { logger } from '../utils/logger.js';
import { AppError } from '../utils/errorHandler.js';
import { ErrorCodes } from '../types/index.js';

/**
 * Service for enhancing images using external API
 */
export class EnhancementService {
  private readonly enhanceApiUrl = 'https://compress-image.fly.dev/upload-enhance';

  /**
   * Enhance an image using the external enhancement API
   * @param imageBuffer - The image buffer to enhance
   * @param contentType - The content type of the image
   * @returns Enhanced image buffer
   */
  async enhanceImage(imageBuffer: ArrayBuffer, contentType: string): Promise<ArrayBuffer> {
    const operationId = crypto.randomUUID();
    
    logger.info('Starting image enhancement', {
      operationId,
      contentType,
      originalSize: imageBuffer.byteLength
    });

    try {
      const response = await fetch(this.enhanceApiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': contentType,
        },
        body: imageBuffer,
      });

      if (!response.ok) {
        throw new AppError(
          `Enhancement API failed with status ${response.status}: ${response.statusText}`,
          response.status >= 400 && response.status < 500 ? ErrorCodes.PROCESSING_FAILED : ErrorCodes.SERVICE_UNAVAILABLE
        );
      }

      const enhancedBuffer = await response.arrayBuffer();
      
      logger.info('Image enhancement completed', {
        operationId,
        originalSize: imageBuffer.byteLength,
        enhancedSize: enhancedBuffer.byteLength,
        compressionRatio: (enhancedBuffer.byteLength / imageBuffer.byteLength).toFixed(2)
      });

      return enhancedBuffer;
    } catch (error) {
      logger.error('Image enhancement failed', error as Error, {
        operationId,
        apiUrl: this.enhanceApiUrl
      });

      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError(
        'Failed to enhance image using external service',
        ErrorCodes.SERVICE_UNAVAILABLE
      );
    }
  }
}

export const enhancementService = new EnhancementService();
