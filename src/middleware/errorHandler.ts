import { Request, Response, NextFunction } from 'express';

export function errorHandler(
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  // Mongoose schema validation failure (e.g. invalid enum value, missing required field)
  if (err.name === 'ValidationError') {
    statusCode = 400;
  }
  // Mongoose failed to cast a value to the expected type (e.g. malformed ObjectId in a URL param)
  else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value for ${err.path}: ${err.value}`;
  }
  // MongoDB duplicate key error (unique index violation)
  else if (err.code === 11000) {
    statusCode = 400;
    message = 'Duplicate value violates a unique constraint';
  }

  console.error(err);

  res.status(statusCode).json({
    success: false,
    message,
    ...(err.errors ? { errors: err.errors } : {}),
  });
}