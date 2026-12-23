const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const readline = require('readline');

const ROOT = path.join(__dirname, '../..');
const ENGINE_PATH = path.join(ROOT, 'core/bin/railway');
const TIMEOUT_MS = 5000;

class EngineError extends Error {}

// Runs the C++ engine as one long-lived child process and talks to it in JSON
// lines. The engine answers commands strictly in order, so commands are sent
// one at a time and each reply belongs to the command at the head of the queue.
class Engine {
  constructor({ dataDir = process.env.DATA_DIR || ROOT, enginePath = ENGINE_PATH } = {}) {
    this.dataDir = dataDir;
    this.enginePath = enginePath;
    this.child = null;
    this.queue = [];
    this.current = null;
  }

  send(command) {
    return new Promise((resolve, reject) => {
      this.queue.push({ command, resolve, reject });
      this.sendNext();
    });
  }

  sendNext() {
    if (this.current || this.queue.length === 0) return;
    this.current = this.queue.shift();
    // Started on first use and again after a crash. Bookings are on disk, so a
    // restarted engine continues where the last one stopped.
    if (!this.child) this.start();
    this.current.timer = setTimeout(() => this.fail('The booking engine did not answer in time'), TIMEOUT_MS);
    this.child.stdin.write(JSON.stringify(this.current.command) + '\n');
  }

  start() {
    fs.mkdirSync(this.dataDir, { recursive: true });
    const child = spawn(this.enginePath, ['--server'], {
      cwd: this.dataDir, // the engine keeps bookings.dat in its working directory
      stdio: ['pipe', 'pipe', 'inherit'],
    });
    this.child = child;
    const failed = (message) => { if (this.child === child) this.fail(message); };
    child.on('error', () => failed('The booking engine could not be started'));
    child.on('exit', () => failed('The booking engine stopped'));
    child.stdin.on('error', () => {}); // a broken pipe is followed by 'exit'
    readline.createInterface({ input: child.stdout }).on('line', (line) => {
      if (this.child === child) this.receive(line);
    });
  }

  receive(line) {
    if (!this.current) return;
    let reply;
    try {
      reply = JSON.parse(line);
    } catch {
      this.fail('The booking engine sent an unreadable reply');
      return;
    }
    const { resolve, timer } = this.current;
    clearTimeout(timer);
    this.current = null;
    resolve(reply);
    this.sendNext();
  }

  // Drops this process, so a late reply can never reach the wrong request.
  fail(message) {
    const { child, current } = this;
    this.child = null;
    this.current = null;
    if (child) child.kill();
    if (current) {
      clearTimeout(current.timer);
      current.reject(new EngineError(message));
    }
    this.sendNext();
  }

  // Closing stdin ends the engine's read loop.
  stop() {
    const { child } = this;
    this.child = null;
    if (!child || child.exitCode !== null) return Promise.resolve();
    return new Promise((resolve) => {
      child.once('exit', resolve);
      child.stdin.end();
    });
  }
}

// Lends out an engine with an empty train, kept in a temporary folder.
async function withSpareEngine(use) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rail-reserve-demo-'));
  const engine = new Engine({ dataDir });
  try {
    return await use(engine);
  } finally {
    await engine.stop();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
}

module.exports = { Engine, EngineError, withSpareEngine };
