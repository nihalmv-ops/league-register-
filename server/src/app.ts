import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import fs from 'fs';
import { config } from './config/env';
import apiRoutes from './routes';
import { notFoundHandler } from './middleware/notFound';
import { errorHandler } from './middleware/errorHandler';
import { sanitizeRequest, createRateLimiter } from './middleware/security';

export const createApp = (): Application => {
  const app: Application = express();

  // Trust reverse proxy headers (Render / Vercel / Nginx)
  app.set('trust proxy', 1);

  // Ensure local uploads directory exists
  if (!fs.existsSync(config.uploadDir)) {
    fs.mkdirSync(config.uploadDir, { recursive: true });
  }

  // Security and utility middleware
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' }, // Allows client apps to render uploaded photos
    })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no Origin header (curl, server-to-server, test runner)
        if (!origin) {
          callback(null, true);
          return;
        }
        const normalized = origin.replace(/\/+$/, '');
        if (config.allowedOrigins.includes(normalized) || config.nodeEnv !== 'production') {
          callback(null, true);
          return;
        }
        callback(new Error(`Origin ${origin} not permitted by CORS policy`));
      },
      credentials: true,
    })
  );

  app.use(morgan(config.nodeEnv === 'development' ? 'dev' : 'combined'));
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Global NoSQL & XSS input sanitization
  app.use(sanitizeRequest);

  // Rate limiting on auth, registration, and general API endpoints
  const authLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: config.nodeEnv === 'production' ? 40 : 300,
    message: 'Too many authentication attempts. Please try again in a few minutes.',
  });
  const registerLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: config.nodeEnv === 'production' ? 25 : 200,
    message: 'Too many registration submissions from this IP. Please wait before trying again.',
  });
  const apiLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    max: config.nodeEnv === 'production' ? 180 : 1000,
  });

  app.use('/api/auth', authLimiter);
  app.use('/api/players/register', registerLimiter);
  app.use('/api', apiLimiter);

  // Static file serving for uploaded photos
  app.use('/uploads', express.static(config.uploadDir));

  // Root welcome & API health check aliases
  app.get('/', (_req, res) => {
    res.json({
      name: 'Football League & Auction API',
      phase: 'Phase 2 - Public Player Registration & Admin Workflow',
      status: 'online',
      endpoints: {
        health: '/api/health',
        registerPlayer: 'POST /api/players/register',
        checkStatus: 'GET /api/players/status/:identifier',
        adminLogin: 'POST /api/auth/login',
        adminPlayers: 'GET /api/players (JWT required)',
        dashboardOverview: '/api/dashboard/overview',
      },
    });
  });

  // Direct health alias
  app.get('/health', (_req, res) => {
    res.redirect('/api/health');
  });

  // Mount modular API routes
  app.use('/api', apiRoutes);

  // Catch-all 404 & Centralized Error Handler
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};

export const app = createApp();
export default app;
