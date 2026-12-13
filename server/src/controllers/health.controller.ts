import { Request, Response } from 'express';
import { getDatabaseStatus } from '../config/db';
import { env } from '../config/env';

export function getHealth(_req: Request, res: Response): void {
  const db = getDatabaseStatus();

  res.status(200).json({
    status: 'ok',
    service: 'TalentMirror AI API',
    phase: 9,
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    database: db,
    aiEngine: {
      provider: 'Google Gemini API',
      configured: env.geminiConfigured,
    },
  });
}
