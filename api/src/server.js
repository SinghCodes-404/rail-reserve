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
const engineService = require('./services/engineService');
const requestLogger = require('./middleware/requestLogger');
const errorHandler = require('./middleware/errorHandler');

// Route imports
const bookingRouter = require('./routes/booking');
const statusRouter = require('./routes/status');

// Initialize Express app
const app = express();

// Configuration from environment
const PORT = process.env.PORT || 3001;
const NODE_ENV = process.env.NODE_ENV || 'development';

/**
 * Middleware Configuration
 * ========================
 */

// CORS middleware - Allow all origins in development
if (NODE_ENV === 'development') {
  app.use(cors());
  console.log('[Server] CORS enabled for development');
}

// JSON body parser middleware
app.use(express.json());

// Request logging middleware
app.use(requestLogger);

/**
 * Routes Configuration
 * ====================
 */

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    engine: 'running',
    timestamp: new Date().toISOString(),
    environment: NODE_ENV
  });
});

// Booking routes (POST /book, DELETE /cancel/:pnr)
app.use('/api/booking', bookingRouter);

// Status routes (GET /status/:pnr, GET /chart, GET /summary)
app.use('/api/status', statusRouter);

// 404 handler for undefined routes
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
