import { config } from '../config.js';

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3
}

interface LogContext {
  [key: string]: any;
}

interface PerformanceMetrics {
  startTime: number;
  stage?: string;
  duration?: number;
}

class Logger {
  private logLevel: LogLevel;
  private serviceName: string;
  private performanceMetrics: Map<string, PerformanceMetrics> = new Map();

  constructor() {
    this.serviceName = config.serviceName;
    this.logLevel = this.getLogLevelFromConfig();
  }

  private getLogLevelFromConfig(): LogLevel {
    switch (config.logging.level.toLowerCase()) {
      case 'debug': return LogLevel.DEBUG;
      case 'info': return LogLevel.INFO;
      case 'warn': return LogLevel.WARN;
      case 'error': return LogLevel.ERROR;
      default: return LogLevel.INFO;
    }
  }

  private shouldLog(level: LogLevel): boolean {
    return level >= this.logLevel;
  }

  private formatLogEntry(level: string, message: string, context?: LogContext): object {
    return {
      timestamp: new Date().toISOString(),
      level,
      service: this.serviceName,
      message,
      ...context
    };
  }

  debug(message: string, context?: LogContext): void {
    if (this.shouldLog(LogLevel.DEBUG)) {
      console.debug(JSON.stringify(this.formatLogEntry('DEBUG', message, context)));
    }
  }

  info(message: string, context?: LogContext): void {
    if (this.shouldLog(LogLevel.INFO)) {
      console.info(JSON.stringify(this.formatLogEntry('INFO', message, context)));
    }
  }

  warn(message: string, context?: LogContext): void {
    if (this.shouldLog(LogLevel.WARN)) {
      console.warn(JSON.stringify(this.formatLogEntry('WARN', message, context)));
    }
  }

  error(message: string, error?: Error, context?: LogContext): void {
    if (this.shouldLog(LogLevel.ERROR)) {
      const errorContext = {
        ...context,
        ...(error && {
          error: {
            message: error.message,
            stack: config.errorHandling.enableStackTrace ? error.stack : undefined,
            name: error.name
          }
        })
      };
      console.error(JSON.stringify(this.formatLogEntry('ERROR', message, errorContext)));
    }
  }

  // Performance monitoring methods
  startPerformanceTracking(operationId: string, stage?: string): void {
    if (config.logging.enablePerformanceMetrics) {
      this.performanceMetrics.set(operationId, {
        startTime: Date.now(),
        stage
      });
    }
  }

  endPerformanceTracking(operationId: string, additionalContext?: LogContext): void {
    if (config.logging.enablePerformanceMetrics) {
      const metrics = this.performanceMetrics.get(operationId);
      if (metrics) {
        const duration = Date.now() - metrics.startTime;
        
        this.info('Performance metrics', {
          operationId,
          stage: metrics.stage,
          duration: `${duration}ms`,
          ...additionalContext
        });

        this.performanceMetrics.delete(operationId);
      }
    }
  }

  logImageProcessingStart(operationId: string, size: number, format: string): void {
    this.info('Starting image processing', {
      operationId,
      originalSize: size,
      format
    });
    this.startPerformanceTracking(operationId, 'full-processing');
  }

  logCompressionStart(operationId: string): void {
    this.debug('Starting image compression', { operationId });
    this.startPerformanceTracking(`${operationId}-compression`, 'compression');
  }

  logCompressionEnd(operationId: string, originalSize: number, compressedSize: number): void {
    this.endPerformanceTracking(`${operationId}-compression`);
    const compressionRatio = (compressedSize / originalSize * 100).toFixed(2);
    
    this.info('Image compression completed', {
      operationId,
      originalSize,
      compressedSize,
      compressionRatio: `${compressionRatio}%`
    });
  }

  logVisionProcessingStart(operationId: string): void {
    this.debug('Starting vision model processing', { operationId });
    this.startPerformanceTracking(`${operationId}-vision`, 'vision-processing');
  }

  logVisionProcessingEnd(operationId: string, success: boolean, modelUsed?: string): void {
    this.endPerformanceTracking(`${operationId}-vision`);
    
    this.info('Vision model processing completed', {
      operationId,
      success,
      modelUsed
    });
  }

  logProcessingComplete(operationId: string, totalSize: number, description: string): void {
    this.endPerformanceTracking(operationId);
    
    this.info('Image processing completed successfully', {
      operationId,
      totalSize,
      descriptionLength: description.length
    });
  }
}

// Export a singleton instance
export const logger = new Logger();