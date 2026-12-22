#!/usr/bin/env node
// Clears all bookings and fills the train with made-up passengers, so that
// every cancellation of a confirmed ticket shows the full promotion chain.
//
//   node scripts/seed-demo.mjs [API address]     default: http://localhost:3001

const base = (process.argv[2] ?? 'http://localhost:3001').replace(/\/$/, '')
const TOTAL = 56 // 32 confirmed, 18 RAC, 6 waiting

const first = {
  F: ['Lakshmi', 'Kavita', 'Priya', 'Neha', 'Sneha', 'Meera', 'Pooja', 'Ritika', 'Nisha', 'Anjali'],
  M: ['Ramesh', 'Mohan', 'Rohit', 'Vikram', 'Arjun', 'Rahul', 'Aditya', 'Sanjay', 'Karan', 'Nikhil'],
}
const last = ['Iyer', 'Verma', 'Sharma', 'Nair', 'Malhotra', 'Rao', 'Gupta']
const preferences = ['LOWER', 'MIDDLE', 'UPPER', 'UPPER', 'MIDDLE']

const count = { F: 0, M: 0 }
const passengers = Array.from({ length: TOTAL }, (_, i) => {
  const gender = i % 3 === 0 ? 'F' : 'M'
  const k = count[gender]++
  return {
    name: `${first[gender][k % 10]} ${last[(k + Math.floor(k / 10)) % 7]}`, // no two alike
    age: 19 + ((i * 17) % 55),
    gender,
    preference: preferences[i % 5],
  }
})

async function call(method, path, body) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(`${method} ${path}: ${data.error}`)
  return data
}

try {
  await call('POST', '/api/admin/reset')
  for (const passenger of passengers) await call('POST', '/api/booking/book', passenger)
  const s = await call('GET', '/api/status/summary')
  console.log(`Confirmed ${s.totalCapacity - s.availableBerths}/${s.totalCapacity}, RAC ${s.racOccupied}/${s.racTotal}, waiting list ${s.wlOccupied}/${s.wlTotal}`)
} catch (err) {
  console.error(`Seeding failed. Is the API running at ${base}?\n${err.message}`)
  process.exit(1)
}
