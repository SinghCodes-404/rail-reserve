require('dotenv').config();

const { createApp } = require('./app');
const { Engine } = require('./engine');

const PORT = process.env.PORT || 3001;
const engine = new Engine();

const server = createApp(engine).listen(PORT, async () => {
  console.log(`API on http://localhost:${PORT}`);
  try {
    await engine.send({ action: 'SUMMARY' });
    console.log('Booking engine is running');
  } catch (err) {
    console.error(`${err.message}. Build it first with: make core`);
  }
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    server.close();
    await engine.stop();
    process.exit(0);
  });
}
