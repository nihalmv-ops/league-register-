import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';
import { sendError } from '../utils/apiResponse';

export interface AppError extends Error {
  statusCode?: number;
  code?: string;
  details?: unknown;
}

export const errorHandler = (
  err: AppError,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  const statusCode = err.statusCode || 500;
  const isProd = process.env.NODE_ENV === 'production';
  const rawMessage = err.message || 'Internal Server Error';
  const safeMessage =
    isProd && statusCode >= 500 ? 'An unexpected internal error occurred.' : rawMessage;

  logger.error(`[${req.method}] ${req.originalUrl} - ${statusCode} - ${rawMessage}`);
  if (err.stack && !isProd) {
    logger.debug(err.stack);
  }

  sendError(res, safeMessage, statusCode, isProd && statusCode >= 500 ? undefined : err.details, err.code);
};
