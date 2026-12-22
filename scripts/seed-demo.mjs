#!/usr/bin/env node
// Clears all bookings and fills the train with made-up passengers.
//
//   node scripts/seed-demo.mjs [API address]     default: http://localhost:3001

const base = (process.argv[2] ?? 'http://localhost:3001').replace(/\/$/, '')

try {
  const res = await fetch(`${base}/api/admin/demo`, { method: 'POST' })
  const s = await res.json()
  if (!res.ok) throw new Error(s.error)
  console.log(`Confirmed ${s.totalCapacity - s.availableBerths}/${s.totalCapacity}, RAC ${s.racOccupied}/${s.racTotal}, waiting list ${s.wlOccupied}/${s.wlTotal}`)
} catch (err) {
  console.error(`Could not fill the train. Is the API running at ${base}?\n${err.message}`)
  process.exit(1)
}
