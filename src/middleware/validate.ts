import { Request, Response, NextFunction } from 'express';
import { ZodType } from 'zod';
import { AppError } from '../utils/AppError';

export function validate(schema: ZodType, source: 'body' | 'query' = 'body') {
  return (req: Request, _res: Response, next: NextFunction) => {
    const input = source === 'query' ? { ...req.query } : req.body;
    const result = schema.safeParse(input);

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      const err = new AppError('Validation failed', 400);
      (err as any).errors = details;
      return next(err);
    }

    if (source !== 'query') {
      req.body = result.data;
    }
    next();
  };
}
