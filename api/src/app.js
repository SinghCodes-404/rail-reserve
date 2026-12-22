const { createHmac, randomBytes } = require('crypto');
const cors = require('cors');
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const { demoPassengers } = require('./demo');
const { EngineError } = require('./engine');
const { playEvening } = require('./evening');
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

// A PNR is enough to cancel a ticket, so the chart must not show other people's.
// They get an id instead: the same for one passenger while the API runs, and
// impossible to turn back into a PNR.
const secret = randomBytes(32);
const idOf = (pnr) => createHmac('sha256', secret).update(pnr).digest('hex').slice(0, 12);
const withId = (ticket) => ({ ...ticket, id: idOf(ticket.pnr) });
const publicView = ({ pnr, age, gender, ...rest }) => (pnr ? { ...rest, gender, id: idOf(pnr) } : rest);

const chartView = (chart) => ({
  ...chart,
  confirmed: chart.confirmed.map(publicView),
  rac: chart.rac.map(publicView),
  waitlist: chart.waitlist.map(publicView),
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
  app.use('/api/status', limit(1000)); // an open page asks every 10 seconds

  // Express 4 does not catch rejected promises, so pass them to the error handler.
  const route = (handler) => (req, res, next) => handler(req, res).catch(next);

  app.post('/api/booking/book', route(async (req, res) => {
    const reply = await engine.send({ action: 'BOOK', ...parseBooking(req.body) });
    if (!reply.success) return res.status(409).json(reply); // the train is full
    res.status(201).json(withId(reply));
  }));

  app.delete('/api/booking/cancel/:pnr', route(async (req, res) => {
    const pnr = parsePNR(req.params.pnr);
    const reply = await engine.send({ action: 'CANCEL', pnr });
    if (!reply.success) return res.status(404).json(reply);
    res.json({ ...reply, promotions: reply.promotions.map(publicView) });
  }));

  app.get('/api/status/status/:pnr', route(async (req, res) => {
    const reply = await engine.send({ action: 'STATUS', pnr: parsePNR(req.params.pnr) });
    if (!reply.success) return res.status(404).json(reply);
    res.json({ ...reply, passenger: withId(reply.passenger) });
  }));

  app.get('/api/status/chart', route(async (req, res) => {
    res.json(chartView(await engine.send({ action: 'CHART' })));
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
    // Three tickets for the visitor: a berth, first in RAC and first waiting.
    // Cancelling the first one moves the other two up.
    const mine = [replies[12], replies[33], replies[51]].map(withId);
    res.json({ ...replies.at(-1), tickets: mine });
  }));

  // The same evening for every visitor, so it is played once and kept.
  let evening = null;
  app.get('/api/demo', route(async (req, res) => {
    evening ??= playEvening(chartView).catch((err) => { evening = null; throw err; });
    const { steps, follow } = await evening;
    res.json({ steps, follow: follow.map(idOf) });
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
