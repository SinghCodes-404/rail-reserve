/**
 * Railway Reservation API - Express Server
 * =========================================
 * Main entry point for the Node.js REST API bridge to the C++ railway engine.
 * 
 * Architecture:
 *   Client (HTTP)
 *     ↓
 *   Express Middleware (CORS, JSON parser, request logger)
 *     ↓
 *   Routes (booking, status)
 *     ↓
 *   Controllers (validation, orchestration)
 *     ↓
 *   EngineService (process management)
 *     ↓
 *   C++ Railway Engine (core logic)
 * 
 * Features:
 *   - CORS support for development
 *   - JSON request/response parsing
 *   - Request logging (Morgan)
 *   - Centralized error handling
 *   - Health check endpoint
 *   - Engine startup verification
 *   - Environment configuration via .env
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const engineService = require('./services/engineService');
const requestLogger = require('./middleware/requestLogger');
const errorHandler = require('./middleware/errorHandler');

// Route imports
const bookingRouter = require('./routes/booking');
const statusRouter = require('./routes/status');
const adminRouter = require('./routes/admin');

// Initialize Express app
const app = express();

// Configuration from environment
const PORT = process.env.PORT || 3001;
const NODE_ENV = process.env.NODE_ENV || 'development';
const ALLOWED_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';

/**
 * Middleware Configuration
 * ========================
 */

// Trust the first proxy (Render.com / any reverse proxy in front of Express).
// Required so express-rate-limit can read the real client IP from X-Forwarded-For.
app.set('trust proxy', 1);

// Security headers — CSP disabled because in production Express serves the
// React SPA and a strict default CSP would block its scripts/styles.
app.use(helmet({ contentSecurityPolicy: false }));

// CORS middleware — whitelist only the known frontend origin
const corsOptions = {
  origin: ALLOWED_ORIGIN,
  methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type'],
};
app.use(cors(corsOptions));
console.log(`[Server] CORS restricted to: ${ALLOWED_ORIGIN}`);

// Rate limiting — booking operations (stricter)
const bookingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later' }
});

// Rate limiting — read operations (relaxed)
const readLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later' }
});

// JSON body parser middleware
app.use(express.json());

// Request logging middleware
app.use(requestLogger);

/**
 * Routes Configuration
 * ====================
 */

// Health check endpoint — pings the C++ engine to verify it's alive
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

// Booking routes (POST /book, DELETE /cancel/:pnr)
app.use('/api/booking', bookingLimiter, bookingRouter);

// Status routes (GET /status/:pnr, GET /chart, GET /summary)
app.use('/api/status', readLimiter, statusRouter);

// Admin routes (POST /reset)
app.use('/api/admin', bookingLimiter, adminRouter);

// In production, Express serves the built React SPA directly.
// Static assets (JS/CSS/images) are served first; any path that isn't a
// real file and doesn't start with /api or /health falls back to index.html
// so that React Router handles client-side navigation.
if (process.env.NODE_ENV === 'production') {
  const distPath = path.join(__dirname, '../../frontend/dist');
  app.use(express.static(distPath));
  app.get(/^(?!\/api|\/health).*/, (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

// 404 handler for undefined API routes
app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.path,
    method: req.method,
    timestamp: new Date().toISOString()
  });
});

/**
 * Error Handling Middleware
 * =========================
 * Must be registered AFTER all other middleware and routes
 */
app.use(errorHandler);

/**
 * Server Startup
 * ==============
 */

async function startServer() {
  try {
    // Verify C++ engine is alive before starting server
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
    
    // Start listening on PORT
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

/**
 * Graceful Shutdown
 * =================
 */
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

// Start the server
startServer();
