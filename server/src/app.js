import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'node:path';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import apiV1Router from './routes/index.js';
import { AppError } from './utils/AppError.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.clientUrl, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  // Only public item images are served statically; private invoices require signed URLs
  app.use('/uploads/public', express.static(path.resolve(process.cwd(), 'uploads', 'public')));

  app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'campus-lost-and-found-api' });
  });

  app.use('/api/v1', apiV1Router);

  app.use((req, res, next) => {
    next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
  });

  app.use(errorHandler);
  return app;
}
