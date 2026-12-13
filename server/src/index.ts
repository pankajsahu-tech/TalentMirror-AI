import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { connectDatabase } from './config/db';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import aiRoutes from './routes/ai.routes';
import analyticsRoutes from './routes/analytics.routes';
import authRoutes from './routes/auth.routes';
import documentRoutes from './routes/document.routes';
import employeeRoutes from './routes/employee.routes';
import endorsementRoutes from './routes/endorsement.routes';
import healthRoutes from './routes/health.routes';
import privacyRoutes from './routes/privacy.routes';
import projectRoutes from './routes/project.routes';

const app = express();
app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin requests (no Origin header) and configured clientUrl / Vercel preview URLs
      if (!origin || origin === env.clientUrl || (process.env.VERCEL && origin.endsWith('.vercel.app'))) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { status: 'error', message: 'Too many requests, please try again later.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { status: 'error', message: 'Too many authentication attempts, please wait.' },
});

app.use('/api', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

let dbConnectPromise: Promise<boolean> | null = null;
app.use(async (_req: Request, _res: Response, next: NextFunction) => {
  if (mongoose.connection.readyState !== 1) {
    if (!dbConnectPromise) {
      dbConnectPromise = connectDatabase().finally(() => {
        dbConnectPromise = null;
      });
    }
    await dbConnectPromise;
  }
  next();
});

app.get('/', (_req, res) => {
  res.json({
    service: 'TalentMirror AI API',
    phase: 9,
    healthEndpoint: '/api/health',
  });
});

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/endorsements', endorsementRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/privacy', privacyRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

if (!process.env.VERCEL) {
  connectDatabase().then(() => {
    app.listen(env.port, () => {
      console.log(`[Server] TalentMirror AI API running at http://localhost:${env.port}`);
    });
  });
}

export default app;
