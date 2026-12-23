// The API of the online demo, without a server. It gives the same answers as
// api/src/app.js, and the engine is the same C++ code, compiled to WebAssembly.
// Everybody has a train of their own, kept in their browser.
import { fillTrain } from '../../../api/src/demo.js'
import { playEvening } from '../../../api/src/evening.js'
import { InputError, parseBooking, parsePNR } from '../../../api/src/validate.js'
import { views } from '../../../api/src/views.js'
import createEngine from './engine.mjs'

const FILE = 'bookings.dat'
const STORAGE_KEY = 'rail-reserve-train'

// Only this visitor sees these ids, so unlike in the API they hide nothing.
const { withId, publicView, chartView } = views((pnr) => `t${pnr}`)

const storage = {
  read: () => { try { return localStorage.getItem(STORAGE_KEY) } catch { return null } },
  // Without storage the train lasts until the page is closed.
  write: (text) => { try { localStorage.setItem(STORAGE_KEY, text) } catch { /* see above */ } },
}

let started = null
function start() {
  started ??= createEngine({ printErr: () => {} }).then((wasm) => {
    const saved = storage.read()
    if (saved) wasm.FS.writeFile(FILE, saved)
    const engineFor = (file) => ({
      async send(command) {
        return JSON.parse(wasm.ccall('railway_handle', 'string', ['string', 'string'], [file, JSON.stringify(command)]))
      },
    })
    return {
      engine: engineFor(FILE),
      spare: engineFor('demo.dat'),
      save: () => storage.write(wasm.FS.readFile(FILE, { encoding: 'utf8' })),
    }
  }).catch((err) => { started = null; throw err })
  return started
}

let evening = null

const routes = {
  'POST /booking/book': async ({ engine }, _, body) => {
    const reply = await engine.send({ action: 'BOOK', ...parseBooking(body) })
    return reply.success ? [201, withId(reply)] : [409, reply]
  },
  'DELETE /booking/cancel': async ({ engine }, pnr) => {
    const reply = await engine.send({ action: 'CANCEL', pnr: parsePNR(pnr) })
    return reply.success ? [200, { ...reply, promotions: reply.promotions.map(publicView) }] : [404, reply]
  },
  'GET /status/status': async ({ engine }, pnr) => {
    const reply = await engine.send({ action: 'STATUS', pnr: parsePNR(pnr) })
    return reply.success ? [200, { ...reply, passenger: withId(reply.passenger) }] : [404, reply]
  },
  'GET /status/chart': async ({ engine }) => [200, chartView(await engine.send({ action: 'CHART' }))],
  'POST /admin/reset': async ({ engine }) => [200, await engine.send({ action: 'RESET' })],
  'POST /admin/demo': async ({ engine }) => {
    const { summary, mine } = await fillTrain(engine)
    return [200, { ...summary, tickets: mine.map(withId) }]
  },
  'GET /demo': async ({ spare }) => {
    evening ??= playEvening(spare, chartView)
    const { steps, follow } = await evening
    return [200, { steps, follow: follow.map((pnr) => `t${pnr}`) }]
  },
}

export async function answer(method, path, body) {
  // Only a PNR can follow the first two parts.
  const [, group, action, pnr] = path.split('/')
  const route = routes[`${method} /${group}${action ? `/${action}` : ''}`]
  const desk = await start()
  try {
    const [status, data] = await route(desk, pnr, body)
    if (method !== 'GET') desk.save()
    return { status, data }
  } catch (err) {
    if (err instanceof InputError) return { status: 400, data: { error: err.message, field: err.field } }
    throw err
  }
}
