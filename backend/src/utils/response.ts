import { Response } from 'express';

export function success(res: Response, data: unknown, statusCode = 200, meta?: unknown) {
  return res.status(statusCode).json({ success: true, data, ...(meta ? { meta } : {}) });
}

export function paginate(res: Response, data: unknown, page: number, limit: number, total: number) {
  return res.status(200).json({
    success: true,
    data,
    meta: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
}

export class AppError extends Error {
  statusCode: number;
  isOperational: boolean;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}
