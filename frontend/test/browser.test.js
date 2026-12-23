import assert from 'node:assert/strict'
import { test } from 'node:test'
import { answer } from '../src/browser/desk.js'

// The online demo answers from src/browser instead of from the API.

const passenger = { name: 'Asha Verma', age: 24, gender: 'F', preference: 'LOWER' }

test('a ticket can be booked, found and cancelled without a server', async () => {
  await answer('POST', '/admin/reset')
  const { status, data: ticket } = await answer('POST', '/booking/book', passenger)
  assert.equal(status, 201)
  assert.equal(ticket.status, 'CONFIRMED')
  const found = await answer('GET', `/status/status/${ticket.pnr}`)
  assert.equal(found.data.passenger.id, ticket.id)
  assert.equal((await answer('DELETE', `/booking/cancel/${ticket.pnr}`)).status, 200)
  assert.equal((await answer('GET', `/status/status/${ticket.pnr}`)).status, 404)
})

test('cancelling on a full train moves two people up', async () => {
  const { data } = await answer('POST', '/admin/demo')
  const [berth, rac, waiting] = data.tickets
  const { data: reply } = await answer('DELETE', `/booking/cancel/${berth.pnr}`)
  assert.deepEqual(reply.promotions.map((p) => p.id), [rac.id, waiting.id])
})

test('a mistake in the form is refused as the API would', async () => {
  const { status, data } = await answer('POST', '/booking/book', { ...passenger, age: 0 })
  assert.equal(status, 400)
  assert.equal(data.field, 'age')
})

test('the live demo leaves the visitor\'s own train alone', async () => {
  const before = await answer('GET', '/status/chart')
  const { data } = await answer('GET', '/demo')
  assert.ok(data.steps.length > 20)
  assert.deepEqual(await answer('GET', '/status/chart'), before)
})
