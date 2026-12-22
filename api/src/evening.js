// The live demo: one evening at the station, from the train pulling in to it
// leaving. It runs on a booking engine of its own in a temporary folder, so it
// never touches real bookings. Every step holds the chart the engine gave.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { demoPassengers } = require('./demo');
const { Engine } = require('./engine');

const LEADS = {
  zoya: { name: 'Zoya Khan', age: 27, gender: 'F', preference: 'UPPER', berthNumber: 18 },
  gopal: { name: 'Gopal Menon', age: 67, gender: 'M', preference: 'UPPER' },
  dev: { name: 'Dev Patel', age: 34, gender: 'M', preference: 'MIDDLE' },
  asha: { name: 'Asha Verma', age: 24, gender: 'F', preference: 'LOWER' },
  farah: { name: 'Farah Ali', age: 31, gender: 'F', preference: 'LOWER' },
};

async function playEvening(view) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rail-reserve-demo-'));
  const engine = new Engine({ dataDir });
  try {
    return await run(engine, view);
  } finally {
    await engine.stop();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
}

async function run(engine, view) {
  const steps = [];
  const crowd = demoPassengers();
  let minute = 20 * 60 + 30;

  // `hold` is how long the site shows a step, in milliseconds.
  async function show(text, hold, scene = 'station') {
    const time = `${Math.floor(minute / 60)}:${String(minute % 60).padStart(2, '0')}`;
    steps.push({ time, text, hold, scene, chart: view(await engine.send({ action: 'CHART' })) });
    minute++;
  }
  const book = (passenger) => engine.send({ action: 'BOOK', ...passenger });

  // Books people from the crowd, two at a time.
  async function rush(count, text) {
    for (let left = count; left > 0; left -= 2) {
      for (const passenger of crowd.splice(0, Math.min(2, left))) await book(passenger);
      await show(text, 450);
      if (left % 4 === 0) minute--;
    }
  }

  async function cancel(ticket) {
    const { promotions: [toBerth, toRac] } = await engine.send({ action: 'CANCEL', pnr: ticket.pnr });
    const second = toRac ? ` ${toRac.name} moves up to RAC.` : '';
    await show(`${ticket.name} cancels. ${toBerth.name} gets berth ${toBerth.berthNumber}.${second}`, 4600);
    minute += 2;
  }

  await show('The Night Mail pulls into New Delhi.', 6800, 'arriving');
  const zoya = await book(LEADS.zoya);
  await show(`Zoya Khan picks berth ${zoya.berthNumber}, by the ceiling.`, 3000);
  const gopal = await book(LEADS.gopal);
  await show(`Gopal Menon is 67, so he is given a lower berth, number ${gopal.berthNumber}.`, 3400);
  const dev = await book(LEADS.dev);
  await show(`Dev Patel asks for a middle berth and gets ${dev.berthNumber}.`, 3000);
  await rush(29, 'Everyone else is booking too.');
  await show('All 32 berths are taken.', 2200);

  await rush(2, 'New passengers wait on the platform with an RAC ticket.');
  const asha = await book(LEADS.asha);
  await show(`Asha Verma gets RAC ${asha.racPosition}. Two people are ahead of her.`, 3600);
  await rush(15, 'RAC is filling up.');
  const farah = await book(LEADS.farah);
  await show('RAC is full, so Farah Ali starts the waiting list.', 3600);
  await rush(4, 'The waiting list grows.');

  await cancel(dev);
  await cancel(gopal);
  await cancel(zoya);
  minute = 21 * 60 + 30;
  await show('The Night Mail leaves for Mumbai with Asha on board.', 6000, 'leaving');

  return { steps, follow: [asha, farah].map((ticket) => ticket.pnr) };
}

module.exports = { playEvening };
