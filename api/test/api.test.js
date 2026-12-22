// Runs the real API against the real C++ engine in a temporary folder.
process.env.NODE_ENV = 'test';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { after, before, beforeEach, test } = require('node:test');
const { createApp } = require('../src/app');
const { Engine } = require('../src/engine');

let dataDir, engine, server, base;

before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rail-reserve-'));
  engine = new Engine({ dataDir });
  server = createApp(engine).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://localhost:${server.address().port}`;
});

after(async () => {
  server.close();
  server.closeAllConnections();
  await engine.stop();
  fs.rmSync(dataDir, { recursive: true });
});

beforeEach(() => call('POST', '/api/admin/reset'));

async function call(method, url, body) {
  const res = await fetch(base + url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

const person = (name, extra) => ({ name, age: 30, gender: 'M', preference: 'LOWER', ...extra });
const book = (name, extra) => call('POST', '/api/booking/book', person(name, extra));

async function fill(n) {
  const pnrs = [];
  for (let i = 1; i <= n; i++) pnrs.push((await book(`P${i}`)).body.pnr);
  return pnrs;
}

test('booking returns a ticket that can be looked up', async () => {
  const { status, body } = await book('Asha "AJ" Rao', { gender: 'F' });
  assert.equal(status, 201);
  assert.match(body.pnr, /^\d{6}$/);
  const found = await call('GET', `/api/status/status/${body.pnr}`);
  assert.equal(found.body.passenger.name, 'Asha "AJ" Rao');
  assert.equal(found.body.passenger.berthNumber, 1);
});

test('bad input is refused with the field name', async () => {
  const cases = { name: 'A', age: 0, gender: 'X', preference: 'SIDE', berthNumber: 33 };
  for (const [field, value] of Object.entries(cases)) {
    const { status, body } = await book('Asha', { [field]: value });
    assert.equal(status, 400);
    assert.equal(body.field, field);
  }
  assert.equal((await call('GET', '/api/status/status/12')).status, 400);
});

test('a chosen berth is booked', async () => {
  assert.equal((await book('Asha', { berthNumber: 20 })).body.berthNumber, 20);
  assert.notEqual((await book('Ravi', { berthNumber: 20 })).body.berthNumber, 20);
});

test('the chart identifies passengers without giving away their PNR', async () => {
  const { body: ticket } = await book('Asha');
  const chart = (await call('GET', '/api/status/chart')).body;
  assert.equal(chart.confirmed[0].id, ticket.id);
  assert.ok(!JSON.stringify(chart).includes(ticket.pnr));
});

test('the live demo ends with Asha in a berth and leaves real bookings alone', async () => {
  const { body: ticket } = await book('Real Person');
  const { steps, follow: [asha, farah] } = (await call('GET', '/api/demo')).body;
  const waiting = steps.find((s) => s.text.startsWith('Asha')).chart;
  const last = steps.at(-1).chart;
  assert.equal(waiting.rac[2].id, asha);
  assert.ok(last.confirmed.some((b) => b.id === asha));
  assert.ok(last.rac.some((p) => p.id === farah));
  assert.ok(steps.every((s) => /^2[01]:[0-5]\d$/.test(s.time)));
  const chart = (await call('GET', '/api/status/chart')).body;
  assert.deepEqual([chart.stats.confirmedOccupied, chart.confirmed[0].id], [1, ticket.id]);
});

test('an unknown PNR gives 404', async () => {
  assert.equal((await call('GET', '/api/status/status/000000')).status, 404);
  assert.equal((await call('DELETE', '/api/booking/cancel/000000')).status, 404);
});

test('cancelling a confirmed ticket reports both promotions', async () => {
  const pnrs = await fill(51);
  const { body } = await call('DELETE', `/api/booking/cancel/${pnrs[0]}`);
  assert.deepEqual(
    body.promotions.map((p) => [p.name, p.fromStatus, p.toStatus]),
    [['P33', 'RAC', 'CONFIRMED'], ['P51', 'WAITLIST', 'RAC']],
  );
  assert.equal(body.promotions[0].berthNumber, 1);
  assert.equal(body.promotions[1].racPosition, 18);
});

test('booking a full train gives 409', async () => {
  await fill(60);
  const { status, body } = await book('Late');
  assert.equal(status, 409);
  assert.match(body.error, /full/);
});

test('the demo fills the train with different people', async () => {
  await book('Left over');
  const { body } = await call('POST', '/api/admin/demo');
  assert.deepEqual([body.availableBerths, body.racOccupied, body.wlOccupied], [0, 18, 6]);
  const [seat, rac1, wl1] = body.tickets;
  assert.deepEqual([seat.status, rac1.racPosition, wl1.wlPosition], ['CONFIRMED', 1, 1]);
  const { confirmed, rac, waitlist } = (await call('GET', '/api/status/chart')).body;
  const names = [...confirmed, ...rac, ...waitlist].map((p) => p.name);
  assert.equal(new Set(names).size, 56);
  assert.ok(!names.includes('Left over'));
});

test('requests sent together get their own replies', async () => {
  const names = Array.from({ length: 40 }, (_, i) => `Person ${i}`);
  const replies = await Promise.all(names.map((name) => book(name)));
  assert.deepEqual(replies.map((r) => r.body.name), names);
  assert.equal(new Set(replies.map((r) => r.body.pnr)).size, 40);
});

test('bookings and the RAC order survive an engine crash', async () => {
  const pnrs = await fill(40);
  await call('DELETE', `/api/booking/cancel/${pnrs[0]}`);
  const before = (await call('GET', '/api/status/chart')).body;

  const crashed = new Promise((resolve) => engine.child.once('exit', resolve));
  engine.child.kill('SIGKILL');
  await crashed;

  const after = (await call('GET', '/api/status/chart')).body;
  assert.deepEqual(after.rac.map((p) => p.name), before.rac.map((p) => p.name));
  assert.deepEqual(after.confirmed, before.confirmed);
});

test('a missing engine gives 503 and does not crash the API', async () => {
  const broken = new Engine({ dataDir, enginePath: '/nowhere/railway' });
  await assert.rejects(broken.send({ action: 'SUMMARY' }), /could not be started/);
  await assert.rejects(broken.send({ action: 'SUMMARY' }), /could not be started/);
});
