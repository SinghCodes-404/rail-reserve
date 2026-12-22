const cors = require('cors');
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const { demoPassengers } = require('./demo');
const { EngineError } = require('./engine');
const { InputError, parseBooking, parsePNR } = require('./validate');

const production = process.env.NODE_ENV === 'production';

const limit = (max) => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: max,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => !production,
  message: { error: 'Too many requests, please try again later' },
});

function createApp(engine) {
  const app = express();
  app.set('trust proxy', 1); // one reverse proxy in front, needed for rate limiting by IP
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173' }));
  app.use(express.json());
  if (process.env.NODE_ENV !== 'test') app.use(morgan(production ? 'combined' : 'dev'));

  app.use('/api/booking', limit(100));
  app.use('/api/admin', limit(100));
  app.use('/api/status', limit(300));

  // Express 4 does not catch rejected promises, so pass them to the error handler.
  const route = (handler) => (req, res, next) => handler(req, res).catch(next);

  app.post('/api/booking/book', route(async (req, res) => {
    const reply = await engine.send({ action: 'BOOK', ...parseBooking(req.body) });
    res.status(reply.success ? 201 : 409).json(reply); // 409: the train is full
  }));

  app.delete('/api/booking/cancel/:pnr', route(async (req, res) => {
    const pnr = parsePNR(req.params.pnr);
    const reply = await engine.send({ action: 'CANCEL', pnr });
    res.status(reply.success ? 200 : 404).json({ ...reply, pnr });
  }));

  app.get('/api/status/status/:pnr', route(async (req, res) => {
    const reply = await engine.send({ action: 'STATUS', pnr: parsePNR(req.params.pnr) });
    res.status(reply.success ? 200 : 404).json(reply);
  }));

  app.get('/api/status/chart', route(async (req, res) => {
    const reply = await engine.send({ action: 'CHART' });
    res.json({ ...reply, generatedAt: new Date().toISOString() });
  }));

  app.get('/api/status/summary', route(async (req, res) => {
    res.json(await engine.send({ action: 'SUMMARY' }));
  }));

  app.post('/api/admin/reset', route(async (req, res) => {
    res.json(await engine.send({ action: 'RESET' }));
  }));

  // Everything is queued in one go, so no other request can slip in between.
  app.post('/api/admin/demo', route(async (req, res) => {
    const replies = await Promise.all([
      engine.send({ action: 'RESET' }),
      ...demoPassengers().map((p) => engine.send({ action: 'BOOK', ...p })),
      engine.send({ action: 'SUMMARY' }),
    ]);
    res.json(replies.at(-1));
  }));

  app.get('/health', route(async (req, res) => {
    await engine.send({ action: 'SUMMARY' });
    res.json({ status: 'ok' });
  }));

  // In production this server also serves the built site. Unknown paths get
  // index.html so that React Router can handle them.
  if (production) {
    const dist = path.join(__dirname, '../../frontend/dist');
    app.use(express.static(dist));
    app.get(/^(?!\/api\/)/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
  }

  app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err instanceof InputError) return res.status(400).json({ error: err.message, field: err.field });
    if (err instanceof EngineError) return res.status(503).json({ error: err.message });
    if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: 'Bad request' });
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

module.exports = { createApp };
