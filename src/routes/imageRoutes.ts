import { Hono } from 'hono';
import { Bindings, ApiResponse, ExtractResponse, HealthResponse } from '../types/index.js';
import { compressImage } from '../services/compressService.js';
import { describeImage } from '../services/visionService.js';
import { createImageProcessor } from '../services/imageProcessor.js';
import { enhancementService } from '../services/enhancementService.js';
import { handleError, AppError } from '../utils/errorHandler.js';
import { validateContentType } from '../utils/validation.js';
import { logger } from '../utils/logger.js';
import { config } from '../config.js';

const imageRoutes = new Hono<{ Bindings: Bindings }>();

/**
 * Health check endpoint
 */
imageRoutes.get('/health', (c) => {
  const startTime = Date.now();
  
  try {
    const response: HealthResponse = {
      status: 'ok',
      version: config.version,
      endpoints: config.endpoints,
      uptime: Date.now() // In a real scenario, this would be calculated from startup time
    };
    
    logger.info('Health check requested', {
      responseTime: `${Date.now() - startTime}ms`
    });
    
    return c.json(response);
  } catch (error) {
    logger.error('Health check failed', error as Error);
    
    return c.json({
      status: 'error',
      version: config.version,
      error: 'Service health check failed'
    } as HealthResponse, 500);
  }
});

/**
 * Main image extraction endpoint
 */
imageRoutes.post('/extract', async (c) => {
  const processingStartTime = Date.now();
  const processor = createImageProcessor();
  const operationId = processor.getOperationId();
  
  try {
    // Validate Content-Type header
    const contentType = c.req.header('Content-Type');
    validateContentType(contentType);
    
    // Get image data from request
    const imageBuffer = await c.req.raw.arrayBuffer();
    
    logger.info('Extract request received', {
      operationId,
      contentType,
      size: imageBuffer.byteLength
    });
    
    // Step 1: Validate and prepare image
    const { buffer: validatedBuffer, format, options } = await processor.validateAndPrepare(
      imageBuffer
    );
    
    // Step 2: Analyze image for optimal processing strategy
    const { estimatedComplexity, recommendedModel } = await processor.analyzeImage(validatedBuffer);
    
    logger.debug('Image analysis completed', {
      operationId,
      complexity: estimatedComplexity,
      model: recommendedModel
    });
    
    // Step 3: Compress and convert to grayscale
    logger.logCompressionStart(operationId);
    const compressedImage = await compressImage(validatedBuffer, c.env);
    logger.logCompressionEnd(operationId, validatedBuffer.byteLength, compressedImage.byteLength);
    
    // Step 4: Get description from vision model
    logger.logVisionProcessingStart(operationId);
    const visionResult = await describeImage(compressedImage, c.env, recommendedModel);
    logger.logVisionProcessingEnd(operationId, true, visionResult.modelUsed);
    
    // Step 5: Validate and create final result
    const processedImage = processor.validateProcessingResult(
      validatedBuffer,
      compressedImage,
      visionResult.description,
      processingStartTime,
      visionResult.neuronsUsed,
      visionResult.estimatedCost,
      visionResult.modelUsed
    );
    
    const response: ApiResponse<ExtractResponse> = {
      success: true,
      data: {
        success: true,
        description: visionResult.description,
        metadata: processedImage.metadata
      }
    };
    
    logger.info('Extract request completed successfully', {
      operationId,
      totalProcessingTime: `${Date.now() - processingStartTime}ms`,
      descriptionLength: visionResult.description.length,
      neuronsUsed: visionResult.neuronsUsed,
      estimatedCostUSD: visionResult.estimatedCost.toFixed(6),
      modelUsed: visionResult.modelUsed
    });
    
    return c.json(response);
    
  } catch (error) {
    const apiError = handleError(error);
    const statusCode = (error instanceof AppError) ? error.statusCode : 500;
    
    logger.error('Extract request failed', error as Error, {
      operationId,
      processingTime: `${Date.now() - processingStartTime}ms`
    });
    
    const response: ApiResponse = {
      success: false,
      error: apiError
    };
    
    return c.json(response, statusCode as any);
  }
});

/**
 * Alternative endpoint that accepts form data
 */
imageRoutes.post('/extract-form', async (c) => {
  const processingStartTime = Date.now();
  const processor = createImageProcessor();
  const operationId = processor.getOperationId();
  
  try {
    // Parse form data
    const formData = await c.req.parseBody();
    const imageFile = formData['image'] as File;
    
    if (!imageFile) {
      throw new Error('No image file provided in form data');
    }
    
    logger.info('Extract form request received', {
      operationId,
      filename: imageFile.name,
      size: imageFile.size,
      type: imageFile.type
    });
    
    // Convert File to ArrayBuffer
    const imageBuffer = await imageFile.arrayBuffer();
    
    // Validate Content-Type from file
    validateContentType(imageFile.type);
    
    // Process the same way as direct binary upload
    const { buffer: validatedBuffer, format, options } = await processor.validateAndPrepare(
      imageBuffer
    );
    
    const { estimatedComplexity, recommendedModel } = await processor.analyzeImage(validatedBuffer);
    
    // Compress image
    logger.logCompressionStart(operationId);
    const compressedImage = await compressImage(validatedBuffer, c.env);
    logger.logCompressionEnd(operationId, validatedBuffer.byteLength, compressedImage.byteLength);
    
    // Get description
    logger.logVisionProcessingStart(operationId);
    const visionResult = await describeImage(compressedImage, c.env, recommendedModel);
    logger.logVisionProcessingEnd(operationId, true, visionResult.modelUsed);
    
    // Create result
    const processedImage = processor.validateProcessingResult(
      validatedBuffer,
      compressedImage,
      visionResult.description,
      processingStartTime,
      visionResult.neuronsUsed,
      visionResult.estimatedCost,
      visionResult.modelUsed
    );
    
    const response: ApiResponse<ExtractResponse> = {
      success: true,
      data: {
        success: true,
        description: visionResult.description,
        metadata: {
          ...processedImage.metadata,
          originalFilename: imageFile.name
        }
      }
    };
    
    logger.info('Extract form request completed successfully', {
      operationId,
      totalProcessingTime: `${Date.now() - processingStartTime}ms`,
      filename: imageFile.name,
      neuronsUsed: visionResult.neuronsUsed,
      estimatedCostUSD: visionResult.estimatedCost.toFixed(6),
      modelUsed: visionResult.modelUsed
    });
    
    return c.json(response);
    
  } catch (error) {
    const apiError = handleError(error);
    const statusCode = (error instanceof AppError) ? error.statusCode : 500;
    
    logger.error('Extract form request failed', error as Error, {
      operationId,
      processingTime: `${Date.now() - processingStartTime}ms`
    });
    
    const response: ApiResponse = {
      success: false,
      error: apiError
    };
    
    return c.json(response, statusCode as any);
  }
});

/**
 * Enhanced form extraction endpoint that uses external image enhancement
 */
imageRoutes.post('/extract-form-enhance', async (c) => {
  const processingStartTime = Date.now();
  const processor = createImageProcessor();
  const operationId = processor.getOperationId();
  
  try {
    // Parse form data
    const formData = await c.req.parseBody();
    const imageFile = formData['image'] as File;
    
    if (!imageFile) {
      throw new Error('No image file provided in form data');
    }
    
    logger.info('Extract form enhance request received', {
      operationId,
      filename: imageFile.name,
      size: imageFile.size,
      type: imageFile.type
    });
    
    // Convert File to ArrayBuffer
    const imageBuffer = await imageFile.arrayBuffer();
    
    // Validate Content-Type from file
    validateContentType(imageFile.type);
    
    // Step 1: Enhance image using external API
    logger.info('Starting image enhancement', { operationId });
    const enhancedBuffer = await enhancementService.enhanceImage(imageBuffer, imageFile.type);
    logger.info('Image enhancement completed', { 
      operationId,
      originalSize: imageBuffer.byteLength,
      enhancedSize: enhancedBuffer.byteLength
    });
    
    // Step 2: Validate and prepare enhanced image
    const { buffer: validatedBuffer, format, options } = await processor.validateAndPrepare(
      enhancedBuffer
    );
    
    // Step 3: Analyze enhanced image for optimal processing strategy
    const { estimatedComplexity, recommendedModel } = await processor.analyzeImage(validatedBuffer);
    
    logger.debug('Enhanced image analysis completed', {
      operationId,
      complexity: estimatedComplexity,
      model: recommendedModel
    });
    
    // Step 4: Get description from vision model using enhanced image directly (no additional compression)
    logger.logVisionProcessingStart(operationId);
    const visionResult = await describeImage(validatedBuffer, c.env, recommendedModel);
    logger.logVisionProcessingEnd(operationId, true, visionResult.modelUsed);
    
    // Step 5: Create result
    const processedImage = processor.validateProcessingResult(
      validatedBuffer,
      validatedBuffer, // Use enhanced image as both original and processed
      visionResult.description,
      processingStartTime,
      visionResult.neuronsUsed,
      visionResult.estimatedCost,
      visionResult.modelUsed
    );
    
    const response: ApiResponse<ExtractResponse> = {
      success: true,
      data: {
        success: true,
        description: visionResult.description,
        metadata: {
          ...processedImage.metadata,
          originalFilename: imageFile.name,
          enhanced: true,
          enhancementApplied: 'external-api',
          originalImageSize: imageBuffer.byteLength,
          enhancedImageSize: enhancedBuffer.byteLength
        }
      }
    };
    
    logger.info('Extract form enhance request completed successfully', {
      operationId,
      totalProcessingTime: `${Date.now() - processingStartTime}ms`,
      filename: imageFile.name,
      neuronsUsed: visionResult.neuronsUsed,
      estimatedCostUSD: visionResult.estimatedCost.toFixed(6),
      modelUsed: visionResult.modelUsed,
      enhanced: true
    });
    
    return c.json(response);
    
  } catch (error) {
    const apiError = handleError(error);
    const statusCode = (error instanceof AppError) ? error.statusCode : 500;
    
    logger.error('Extract form enhance request failed', error as Error, {
      operationId,
      processingTime: `${Date.now() - processingStartTime}ms`
    });
    
    const response: ApiResponse = {
      success: false,
      error: apiError
    };
    
    return c.json(response, statusCode as any);
  }
});

/**
 * Service status endpoint with more detailed information
 */
imageRoutes.get('/status', async (c) => {
  try {
    // Test AI service connectivity
    let aiServiceStatus = 'unknown';
    try {
      // Simple test to see if AI binding is available
      if (c.env.AI && typeof c.env.AI.run === 'function') {
        aiServiceStatus = 'available';
      } else {
        aiServiceStatus = 'unavailable';
      }
    } catch {
      aiServiceStatus = 'unavailable';
    }
    
    const status = {
      service: config.serviceName,
      version: config.version,
      status: 'operational',
      timestamp: new Date().toISOString(),
      services: {
        ai: aiServiceStatus,
        compression: 'available' // Assuming compression service is available
      },
      configuration: {
        maxImageSize: config.image.maxSizeBytes,
        supportedFormats: config.image.allowedFormats,
        targetCompressionSize: config.image.targetCompressionSize,
        visionModel: config.visionModel.modelName
      }
    };
    
    logger.debug('Status endpoint accessed', { aiServiceStatus });
    
    return c.json(status);
  } catch (error) {
    logger.error('Status endpoint failed', error as Error);
    
    return c.json({
      service: config.serviceName,
      version: config.version,
      status: 'error',
      error: 'Failed to determine service status'
    }, 500);
  }
});

export default imageRoutes;