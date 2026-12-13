import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import multer from 'multer';

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    status: 'error',
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(
  err: Error & { code?: number | string; keyValue?: Record<string, unknown> },
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'File exceeds the 5 MB size limit'
        : err.code === 'LIMIT_FILE_COUNT'
        ? 'Maximum 10 files per upload batch'
        : err.message;
    res.status(400).json({ status: 'error', message });
    return;
  }

  if (err.message && err.message.startsWith('Unsupported file')) {
    res.status(400).json({ status: 'error', message: err.message });
    return;
  }

  if (err.message && err.message.includes('spreadsheets are supported')) {
    res.status(400).json({ status: 'error', message: err.message });
    return;
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const messages = Object.values(err.errors).map((e) => e.message);
    res.status(400).json({
      status: 'error',
      message: messages[0] || 'Validation failed',
    });
    return;
  }

  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({
      status: 'error',
      message: `Invalid identifier format for ${err.path}`,
    });
    return;
  }

  if (err.code === 11000) {
    const field = err.keyValue ? Object.keys(err.keyValue)[0] : 'field';
    res.status(409).json({
      status: 'error',
      message: `Duplicate value for ${field}`,
    });
    return;
  }

  console.error('[Server Error]', err);
  res.status(500).json({
    status: 'error',
    message: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
  });
}
