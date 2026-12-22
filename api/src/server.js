require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const engineService = require('./services/engineService');
const requestLogger = require('./middleware/requestLogger');
const errorHandler = require('./middleware/errorHandler');

const bookingRouter = require('./routes/booking');
const statusRouter = require('./routes/status');
const adminRouter = require('./routes/admin');

const app = express();

const PORT = process.env.PORT || 3001;
const NODE_ENV = process.env.NODE_ENV || 'development';
const ALLOWED_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';

app.set('trust proxy', 1);

app.use(helmet({ contentSecurityPolicy: false }));

const corsOptions = {
  origin: ALLOWED_ORIGIN,
  methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type'],
};
app.use(cors(corsOptions));
console.log(`[Server] CORS restricted to: ${ALLOWED_ORIGIN}`);

const bookingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later' }
});

const readLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later' }
});

app.use(express.json());

app.use(requestLogger);

app.get('/health', async (req, res) => {
  try {
    const summary = await engineService.getSummary();
    if (summary.success) {
      res.status(200).json({
        status: 'ok',
        engine: 'running',
        availability: {
          availableBerths: summary.availableBerths,
          racOccupied: summary.racOccupied,
          wlOccupied: summary.wlOccupied
        },
        timestamp: new Date().toISOString(),
        environment: NODE_ENV
      });
    } else {
      res.status(503).json({
        status: 'degraded',
        engine: 'error',
        error: summary.error,
        timestamp: new Date().toISOString()
      });
    }
  } catch (err) {
    res.status(503).json({
      status: 'down',
      engine: 'unreachable',
      error: err.message,
      timestamp: new Date().toISOString()
    });
  }
});

app.use('/api/booking', bookingLimiter, bookingRouter);

app.use('/api/status', readLimiter, statusRouter);

app.use('/api/admin', bookingLimiter, adminRouter);

if (process.env.NODE_ENV === 'production') {
  const distPath = path.join(__dirname, '../../frontend/dist');
  app.use(express.static(distPath));
  app.get(/^(?!\/api|\/health).*/, (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.path,
    method: req.method,
    timestamp: new Date().toISOString()
  });
});

app.use(errorHandler);

async function startServer() {
  try {
    console.log('[Server] Verifying C++ engine connectivity...');

    try {
      const summary = await engineService.getSummary();

      if (summary.success) {
        console.log('[Server] ✅ C++ engine is alive and responding');
        console.log('[Server] Current capacity:', {
          availableBerths: summary.availableBerths,
          racOccupied: summary.racOccupied,
          wlOccupied: summary.wlOccupied
        });
      } else {
        console.warn('[Server] ⚠️  Engine responded but with error:', summary.error);
      }
    } catch (engineErr) {
      console.warn('[Server] ⚠️  Could not verify engine on startup:', engineErr.message);
      console.warn('[Server] Continuing anyway - engine may start later');
    }

    app.listen(PORT, () => {
      console.log('\n╔════════════════════════════════════════════════════════════╗');
      console.log('║                                                            ║');
      console.log(`║   🚀 Railway Reservation API running on port ${PORT}        ║`);
      console.log(`║   Environment: ${NODE_ENV.toUpperCase().padEnd(42)}║`);
      console.log(`║   C++ Engine: ./core/bin/railway                   ║`);
      console.log('║                                                            ║');
      console.log('║   Available Endpoints:                                     ║');
      console.log('║   - POST   /api/booking/book           (book ticket)       ║');
      console.log('║   - DELETE /api/booking/cancel/:pnr    (cancel ticket)     ║');
      console.log('║   - GET    /api/status/status/:pnr     (get PNR status)    ║');
      console.log('║   - GET    /api/status/chart           (get train chart)   ║');
      console.log('║   - GET    /api/status/summary         (get availability)  ║');
      console.log('║   - GET    /health                     (health check)      ║');
      console.log('║   - POST   /api/admin/reset            (reset all state)   ║');
      console.log('║                                                            ║');
      console.log('╚════════════════════════════════════════════════════════════╝\n');
    });
  } catch (err) {
    console.error('[Server] Fatal error during startup:', err.message);
    process.exit(1);
  }
}

process.on('SIGTERM', async () => {
  console.log('[Server] SIGTERM received - shutting down gracefully...');
  await engineService.shutdown();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('[Server] SIGINT received - shutting down gracefully...');
  await engineService.shutdown();
  process.exit(0);
});

startServer();
