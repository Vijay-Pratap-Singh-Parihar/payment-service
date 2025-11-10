import { Request, Response, NextFunction } from 'express';
import { AppError } from '../../shared/errors/app-error';
import { Logger } from '../../shared/logging/logger';

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction) {
  const correlationId = (res.locals as { correlationId?: string }).correlationId;

  if (err instanceof AppError) {
    Logger.warn(err.message, correlationId, { statusCode: err.statusCode });
    return res.status(err.statusCode).json({
      error: {
        message: err.message,
        statusCode: err.statusCode,
        correlationId,
      },
    });
  }

  Logger.error('Unexpected error', correlationId, { error: String(err) });
  return res.status(500).json({
    error: {
      message: 'Internal server error',
      statusCode: 500,
      correlationId,
    },
  });
}

