import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import { authRouter } from './routes/auth.js';
import { publicRouter } from './routes/public.js';
import { adminRouter } from './routes/admin.js';
import { claimRouter } from './routes/claim.js';

let mongoConnected = false;

export const setMongoConnected = (connected) => {
  mongoConnected = connected;
};

export const createApp = (beforeRoutes) => {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());

  const allowedOrigins = new Set([process.env.CLIENT_URL].filter(Boolean));
  app.use(cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) return callback(null, true);
      if (process.env.NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true
  }));
  app.set('trust proxy', 1);
  if (beforeRoutes) app.use(beforeRoutes);

  // Health check - no DB required
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      database: mongoConnected ? 'connected' : 'not connected'
    });
  });

  // Routes
  app.use('/api/auth', authRouter);
  app.use('/api/public/items', publicRouter);
  app.use('/api/public/claims', claimRouter);
  app.use('/t', claimRouter);
  app.use('/api/admin', adminRouter);

  // Error handling
  app.use(notFound);
  app.use(errorHandler);

  return app;
};

let vercelDatabaseConnection;

const ensureVercelDatabaseConnection = () => {
  if (!vercelDatabaseConnection) {
    const connection = Promise.all([
      import('./config/env.js'),
      import('./db/connect.js')
    ])
      .then(([{ config }, { connectDB }]) => connectDB(config.MONGODB_URI))
      .then(() => setMongoConnected(true));

    vercelDatabaseConnection = connection
      .catch((error) => {
        vercelDatabaseConnection = undefined;
        throw error;
      });
  }

  return vercelDatabaseConnection;
};

const initializeVercelDatabase = (req, res, next) => {
  ensureVercelDatabaseConnection().then(() => next(), next);
};

const vercelApp = createApp(initializeVercelDatabase);
export default vercelApp;
