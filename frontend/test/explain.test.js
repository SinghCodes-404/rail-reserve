import assert from 'node:assert/strict'
import { test } from 'node:test'
import { explainCancellation } from '../src/lib/explain.js'

const titles = (ticket, promotions) => explainCancellation(ticket, promotions).map((s) => s.title)
const toBerth = { name: 'Mohan', toStatus: 'CONFIRMED', berthNumber: 12 }
const toRAC = { name: 'Vikram', toStatus: 'RAC', racPosition: 18 }

test('a confirmed cancellation explains every step in order', () => {
  const ticket = { name: 'Nikhil', status: 'CONFIRMED', berthNumber: 12 }
  assert.deepEqual(titles(ticket, [toBerth, toRAC]), [
    'Nikhil left berth 12', 'Mohan got berth 12', 'Vikram moved up to RAC 18',
  ])
  assert.match(explainCancellation(ticket, [])[0].why, /free to book/)
})

test('RAC and waiting list cancellations are explained', () => {
  const rac = { name: 'Asha', status: 'RAC', racPosition: 4 }
  assert.deepEqual(titles(rac, [toRAC]), ['Asha left the RAC queue', 'Vikram moved up to RAC 18'])
  assert.match(explainCancellation(rac, [])[0].why, /Nobody was waiting/)
  assert.deepEqual(titles({ name: 'Ravi', status: 'WAITLIST' }, []), ['Ravi left the waiting list'])
})
