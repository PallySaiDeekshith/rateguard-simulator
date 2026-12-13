import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import simulateRoutes from './routes/simulateRoutes.js';
import boundaryDemoRoutes from './routes/boundaryDemoRoutes.js';
import benchmarkRoutes from './routes/benchmarkRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import { ValidationError } from './utils/validation.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_DIST_DIR = path.resolve(__dirname, '../../frontend/dist');

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.use('/api/health', healthRoutes);
  app.use('/api/simulate', simulateRoutes);
  app.use('/api/boundary-demo', boundaryDemoRoutes);
  app.use('/api/benchmark', benchmarkRoutes);

  // 404 handler for unknown API routes
  app.use('/api/*', (req, res) => {
    res.status(404).json({
      error: `Endpoint not found: ${req.method} ${req.originalUrl}`,
    });
  });

  // Serve built React frontend in production when frontend/dist is present
  if (fs.existsSync(path.join(FRONTEND_DIST_DIR, 'index.html'))) {
    app.use(express.static(FRONTEND_DIST_DIR));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(FRONTEND_DIST_DIR, 'index.html'));
    });
  }

  // Centralized error handling middleware
  app.use((err, _req, res, _next) => {
    if (err instanceof ValidationError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid JSON payload.' });
    }
    console.error('[RateGuard API Error]', err);
    return res.status(500).json({
      error: 'Internal server error.',
    });
  });

  return app;
}
