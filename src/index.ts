import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger as honoLogger } from 'hono/logger';
import { Bindings, ApiResponse } from './types/index.js';
import imageRoutes from './routes/imageRoutes.js';
import { logger } from './utils/logger.js';
import { config } from './config.js';
import { handleError } from './utils/errorHandler.js';

const app = new Hono<{ Bindings: Bindings }>();

// Global middleware
app.use('*', cors({
  origin: ['http://localhost:3000', 'https://localhost:3000'],
  allowMethods: ['GET', 'POST', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));

// Request logging middleware
app.use('*', honoLogger((message, ...rest) => {
  logger.debug('HTTP Request', { message, details: rest });
}));

// Global error handler
app.onError(async (err, c) => {
  logger.error('Unhandled error in request', err, {
    path: c.req.path,
    method: c.req.method,
    userAgent: c.req.header('User-Agent')
  });

  const apiError = handleError(err);
  const statusCode = (err as any).status || 500;

  const response: ApiResponse = {
    success: false,
    error: apiError
  };

  return c.json(response, statusCode);
});

// Root endpoint - basic service info
app.get('/', (c) => {
  logger.debug('Root endpoint accessed');
  
  return c.json({
    service: config.serviceName,
    version: config.version,
    status: 'running',
    endpoints: config.endpoints,
    documentation: '/status'
  });
});

// Mount image processing routes
app.route('/', imageRoutes);

// Catch-all for undefined routes
app.all('*', (c) => {
  logger.warn('Route not found', {
    path: c.req.path,
    method: c.req.method,
    userAgent: c.req.header('User-Agent')
  });

  const response: ApiResponse = {
    success: false,
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: `Route ${c.req.method} ${c.req.path} not found`,
      details: `Available endpoints: ${config.endpoints.join(', ')}`
    }
  };

  return c.json(response, 404);
});

logger.info('Image Extractor Worker initialized', {
  version: config.version,
  endpoints: config.endpoints,
  environment: 'production' // This would normally come from env vars
});

export default app;
