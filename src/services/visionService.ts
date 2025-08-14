import { Bindings, VisionModelResponse } from '../types/index.js';
import { config } from '../config.js';
import { errors } from '../utils/errorHandler.js';
import { logger } from '../utils/logger.js';

interface VisionModelOptions {
  image: number[];
  prompt: string;
  max_tokens: number;
}

export async function describeImage(
  imageBuffer: ArrayBuffer, 
  env: Bindings, 
  modelName?: string
): Promise<{ description: string; neuronsUsed: number; estimatedCost: number; modelUsed: string }> {
  const selectedModel = modelName || config.visionModel.modelName;
  const prompt = config.visionModel.defaultPrompt;
  
  try {
    logger.debug('Starting vision model processing', {
      model: selectedModel,
      imageSize: imageBuffer.byteLength,
      promptLength: prompt.length
    });
    
    // Convert ArrayBuffer to array of numbers as expected by the model
    const imageArray = Array.from(new Uint8Array(imageBuffer));
    
    const modelOptions: VisionModelOptions = {
      image: imageArray,
      prompt,
      max_tokens: config.visionModel.maxTokens,
    };

    // Set up timeout for the AI request
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), config.visionModel.timeout);

    let response: VisionModelResponse;
    
    try {
      logger.debug('Sending request to AI model', { 
        model: selectedModel,
        maxTokens: config.visionModel.maxTokens 
      });
      
      response = await env.AI.run(selectedModel, modelOptions);
      clearTimeout(timeoutId);
      
    } catch (error) {
      clearTimeout(timeoutId);
      
      // If primary model fails and we haven't tried fallback yet
      if (selectedModel !== config.visionModel.fallbackModel && modelName !== config.visionModel.fallbackModel) {
        logger.warn('Primary vision model failed, trying fallback', {
          primaryModel: selectedModel,
          fallbackModel: config.visionModel.fallbackModel,
          error: (error as Error).message
        });
        
        // Retry with fallback model
        return await describeImage(imageBuffer, env, config.visionModel.fallbackModel);
      }
      
      throw error;
    }

    // Validate response
    if (!response) {
      throw errors.visionModelFailed('No response from vision model');
    }

    logger.debug('Vision model raw response', {
      model: selectedModel,
      response: JSON.stringify(response),
      responseType: typeof response,
      responseKeys: Object.keys(response || {})
    });

    // Handle different response formats from different models
    let description = '';
    if (typeof response === 'string') {
      description = response;
    } else if (response.response) {
      description = response.response;
    } else if (response.result) {
      description = response.result;
    } else if (response.text) {
      description = response.text;
    } else if (response.content) {
      description = response.content;
    } else if (response.description) {
      description = response.description;
    } else {
      // If none of the expected fields exist, try to extract any string value
      const responseStr = JSON.stringify(response);
      logger.error('Unexpected response structure from vision model', undefined, {
        model: selectedModel,
        responseStr: responseStr.slice(0, 500),
        responseKeys: Object.keys(response || {})
      });
      throw errors.visionModelFailed(`Invalid response structure from vision model: ${responseStr.slice(0, 200)}`);
    }

    if (!description || typeof description !== 'string') {
      throw errors.visionModelFailed('Vision model returned non-string response');
    }

    description = description.trim();
    
    if (description.length === 0) {
      throw errors.visionModelFailed('Vision model returned empty description');
    }

    // Basic quality check for the description
    if (description.length < 10) {
      logger.warn('Vision model returned very short description', {
        model: selectedModel,
        descriptionLength: description.length,
        description
      });
    }

    // Calculate neurons and cost
    const neuronsUsed = config.visionModel.neuronCosts[selectedModel as keyof typeof config.visionModel.neuronCosts] || 280;
    const estimatedCost = neuronsUsed * config.costs.neuronPriceUSD;

    logger.info('Vision model processing completed successfully', {
      model: selectedModel,
      descriptionLength: description.length,
      imageSize: imageBuffer.byteLength,
      neuronsUsed,
      estimatedCostUSD: estimatedCost.toFixed(6)
    });

    return {
      description,
      neuronsUsed,
      estimatedCost,
      modelUsed: selectedModel
    };
    
  } catch (error) {
    const errorObj = error as Error;
    
    if (errorObj.name === 'AbortError') {
      logger.error('Vision model processing timed out', errorObj, {
        model: selectedModel,
        timeout: config.visionModel.timeout
      });
      throw errors.visionModelFailed(`Vision model timeout after ${config.visionModel.timeout}ms`);
    }

    logger.error('Vision model processing failed', errorObj, {
      model: selectedModel,
      imageSize: imageBuffer.byteLength
    });

    // Re-throw if it's already an AppError
    if ((error as any).constructor.name === 'AppError') {
      throw error;
    }

    // Handle specific AI service errors
    if (error instanceof Error) {
      if (error.message.includes('model not found') || error.message.includes('invalid model')) {
        throw errors.visionModelFailed(`Model ${selectedModel} is not available`);
      }
      
      if (error.message.includes('rate limit') || error.message.includes('quota')) {
        throw errors.serviceUnavailable('Vision Model', 'Rate limit exceeded');
      }
      
      if (error.message.includes('timeout')) {
        throw errors.visionModelFailed('Vision model request timed out');
      }
    }

    throw errors.visionModelFailed(
      `Failed to generate description: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}
