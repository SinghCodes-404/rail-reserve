import assert from 'node:assert/strict'
import { test } from 'node:test'
import { code39 } from '../src/lib/code39.js'
import { BAYS, followTickets, nextPlace, shortName } from '../src/lib/tickets.js'

const chart = (parts) => ({ confirmed: [], rac: [], waitlist: [], ...parts })
const notFound = async () => { throw Object.assign(new Error('PNR not found'), { status: 404 }) }

test('the bays cover berths 1 to 32 once', () => {
  assert.deepEqual(BAYS.flat().sort((a, b) => a - b), Array.from({ length: 32 }, (_, i) => i + 1))
})

test('the next place is a berth, then RAC, then the waiting list', () => {
  const at = (confirmedOccupied, racOccupied, wlOccupied) => nextPlace({
    stats: { confirmedOccupied, confirmedTotal: 32, racOccupied, racTotal: 18, wlOccupied, wlTotal: 10 },
  })
  assert.deepEqual(at(30, 0, 0), { status: 'CONFIRMED', left: 2 })
  assert.deepEqual(at(32, 4, 0), { status: 'RAC', racPosition: 5 })
  assert.deepEqual(at(32, 18, 9), { status: 'WAITLIST', wlPosition: 10 })
  assert.deepEqual(at(32, 18, 10), { status: 'FULL' })
})

test('a ticket follows its passenger from RAC to a berth', async () => {
  const before = [{ pnr: '1', id: 'a', name: 'Mohan', status: 'RAC', racSlot: 0, racPosition: 1 }]
  const place = { id: 'a', status: 'CONFIRMED', berthNumber: 12, berthType: 'MIDDLE' }
  const { tickets, moved } = await followTickets(before, chart({ confirmed: [place] }), notFound)
  assert.equal(tickets[0].berthNumber, 12)
  assert.equal(tickets[0].racPosition, undefined)
  assert.deepEqual(moved, tickets)
})

test('moving up inside a queue is not announced', async () => {
  const before = [{ pnr: '1', id: 'a', status: 'RAC', racPosition: 3 }]
  const { tickets, moved } = await followTickets(before, chart({ rac: [{ id: 'a', status: 'RAC', racPosition: 2 }] }), notFound)
  assert.equal(tickets[0].racPosition, 2)
  assert.deepEqual(moved, [])
})

test('unchanged tickets keep the same array', async () => {
  const before = [{ pnr: '1', id: 'a', status: 'RAC', racPosition: 3 }]
  assert.equal((await followTickets(before, chart({ rac: [{ id: 'a', status: 'RAC', racPosition: 3 }] }), notFound)).tickets, before)
})

test('a ticket with an old id is looked up by PNR, and a missing one is cancelled', async () => {
  const before = [{ pnr: '1', id: 'old', status: 'CONFIRMED', berthNumber: 4 }]
  const found = await followTickets(before, chart(), async () => ({ id: 'new', status: 'CONFIRMED', berthNumber: 4 }))
  assert.equal(found.tickets[0].id, 'new')
  const gone = await followTickets(before, chart(), notFound)
  assert.deepEqual([gone.tickets[0].status, gone.tickets[0].was], ['CANCELLED', 'Berth 4'])
  const offline = await followTickets(before, chart(), async () => { throw new Error('offline') })
  assert.equal(offline.tickets, before)
})

test('names are shortened', () => {
  assert.equal(shortName('Mohan Lal Sharma'), 'Mohan S')
  assert.equal(shortName('Asha'), 'Asha')
})

test('every barcode character has five bars', () => {
  assert.equal(code39('0123456789').bars.length, 12 * 5)
})
