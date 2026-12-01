import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError } from '../utils/app-error.js';


export const notFound: RequestHandler = () => {
  throw new AppError(404, 'Route not found');
};

export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
      ...(error.errors && { errors: error.errors }),
    });
    return;
  }

  if (typeof error === 'object' && error !== null && 'type' in error) {
    if (error.type === 'entity.parse.failed') {
      res.status(400).json({
        success: false,
        message: 'Validation Error',
        errors: [{ field: 'body', message: 'Invalid JSON' }],
      });
      return;
    }

    
    if (error.type === 'entity.too.large') {
      res.status(413).json({ success: false, message: 'Request body is too large' });
      return;
    }
  }

  if (error instanceof URIError) {
    res.status(400).json({ success: false, message: 'Invalid URL' });
    return;
  }

  console.error('Unexpected request error:', error);
  res.status(500).json({ success: false, message: 'Internal Server Error' });
};
