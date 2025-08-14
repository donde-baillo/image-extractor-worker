import { ImageProcessingOptions, ProcessingMetadata } from '../types/index.js';
import { validateImageBuffer, validateImageFormat, validateProcessingOptions } from '../utils/validation.js';
import { errors } from '../utils/errorHandler.js';
import { logger } from '../utils/logger.js';
import { config } from '../config.js';

export interface ProcessedImage {
  data: ArrayBuffer;
  metadata: ProcessingMetadata;
}

export class ImageProcessor {
  private operationId: string;

  constructor(operationId: string = this.generateOperationId()) {
    this.operationId = operationId;
  }

  private generateOperationId(): string {
    return `img-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Validates and prepares image for processing
   */
  async validateAndPrepare(imageBuffer: ArrayBuffer, options?: ImageProcessingOptions): Promise<{
    buffer: ArrayBuffer;
    format: string;
    options: ImageProcessingOptions;
  }> {
    const startTime = Date.now();
    
    try {
      // Validate buffer
      validateImageBuffer(imageBuffer);
      
      // Detect and validate format
      const format = validateImageFormat(imageBuffer);
      
      // Validate options
      const validatedOptions = validateProcessingOptions(options || {});
      
      logger.logImageProcessingStart(this.operationId, imageBuffer.byteLength, format);
      
      return {
        buffer: imageBuffer,
        format,
        options: validatedOptions
      };
    } catch (error) {
      logger.error('Image validation failed', error as Error, {
        operationId: this.operationId,
        bufferSize: imageBuffer.byteLength
      });
      throw error;
    }
  }

  /**
   * Converts ArrayBuffer to format expected by vision models
   */
  convertToModelFormat(imageBuffer: ArrayBuffer): number[] {
    try {
      logger.debug('Converting image to model format', { operationId: this.operationId });
      
      // Convert ArrayBuffer to array of numbers as expected by Cloudflare AI models
      return Array.from(new Uint8Array(imageBuffer));
    } catch (error) {
      logger.error('Failed to convert image to model format', error as Error, {
        operationId: this.operationId
      });
      throw errors.processingFailed('Failed to convert image to model format');
    }
  }

  /**
   * Creates metadata object from processing information
   */
  createMetadata(
    originalSize: number,
    processedSize: number,
    format: string,
    processingStartTime: number,
    neuronsUsed?: number,
    estimatedCost?: number,
    modelUsed?: string
  ): ProcessingMetadata {
    const processingTime = Date.now() - processingStartTime;
    const compressionRatio = parseFloat((processedSize / originalSize).toFixed(4));

    return {
      originalSize,
      processedSize,
      compressionRatio,
      processingTime,
      format,
      ...(neuronsUsed !== undefined && { neuronsUsed }),
      ...(estimatedCost !== undefined && { estimatedCost }),
      ...(modelUsed !== undefined && { modelUsed })
    };
  }

  /**
   * Performs basic image analysis to provide additional context
   */
  async analyzeImage(imageBuffer: ArrayBuffer): Promise<{
    estimatedComplexity: 'low' | 'medium' | 'high';
    recommendedModel: string;
  }> {
    try {
      const size = imageBuffer.byteLength;
      
      // Simple heuristics for complexity estimation
      let complexity: 'low' | 'medium' | 'high' = 'medium';
      let recommendedModel = config.visionModel.modelName;
      
      if (size < 100 * 1024) { // < 100KB
        complexity = 'low';
      } else if (size > 500 * 1024) { // > 500KB
        complexity = 'high';
        recommendedModel = config.visionModel.fallbackModel;
      }
      
      logger.debug('Image analysis completed', {
        operationId: this.operationId,
        size,
        complexity,
        recommendedModel
      });
      
      return { estimatedComplexity: complexity, recommendedModel };
    } catch (error) {
      logger.warn('Image analysis failed, using defaults', {
        operationId: this.operationId,
        error: (error as Error).message
      });
      
      return {
        estimatedComplexity: 'medium',
        recommendedModel: config.visionModel.modelName
      };
    }
  }

  /**
   * Validates processing result and creates final response
   */
  validateProcessingResult(
    originalBuffer: ArrayBuffer,
    processedBuffer: ArrayBuffer,
    description: string,
    processingStartTime: number,
    neuronsUsed?: number,
    estimatedCost?: number,
    modelUsed?: string
  ): ProcessedImage {
    if (!processedBuffer || processedBuffer.byteLength === 0) {
      throw errors.processingFailed('Processed image is empty');
    }

    if (!description || description.trim().length === 0) {
      throw errors.visionModelFailed('Generated description is empty');
    }

    const format = validateImageFormat(processedBuffer);
    const metadata = this.createMetadata(
      originalBuffer.byteLength,
      processedBuffer.byteLength,
      format,
      processingStartTime,
      neuronsUsed,
      estimatedCost,
      modelUsed
    );

    logger.logProcessingComplete(this.operationId, processedBuffer.byteLength, description);

    return {
      data: processedBuffer,
      metadata
    };
  }

  /**
   * Gets the current operation ID
   */
  getOperationId(): string {
    return this.operationId;
  }
}

// Helper function to create a new processor instance
export const createImageProcessor = (operationId?: string): ImageProcessor => {
  return new ImageProcessor(operationId);
};