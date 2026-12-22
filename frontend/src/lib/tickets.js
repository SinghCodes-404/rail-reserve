export const BERTH_TYPES = ['LOWER', 'MIDDLE', 'UPPER']

export const lower = (s) => s.toLowerCase()
export const titleCase = (s) => s[0] + s.slice(1).toLowerCase()

// The eight bays of the coach, each with its berths from top to bottom.
export const BAYS = Array.from({ length: 8 }, (_, i) => [17 + i, 9 + i, 1 + i, 25 + i])

export function placeText(ticket) {
  switch (ticket.status) {
    case 'CONFIRMED': return `Berth ${ticket.berthNumber}`
    case 'RAC': return `RAC ${ticket.racPosition}`
    case 'WAITLIST': return `Waiting list ${ticket.wlPosition}`
    default: return 'Cancelled'
  }
}

// "Mohan Sharma" is "Mohan S" where space is short.
export function shortName(name) {
  const [first, ...rest] = name.trim().split(/\s+/)
  return rest.length > 0 ? `${first} ${rest.at(-1)[0]}` : first
}

export function freeByType(chart) {
  const free = { LOWER: 0, MIDDLE: 0, UPPER: 0 }
  for (const berth of chart?.confirmed ?? []) if (!berth.occupied) free[berth.berthType]++
  return free
}

// What the next passenger to book would get.
export function nextPlace(chart) {
  const { confirmedOccupied, confirmedTotal, racOccupied, racTotal, wlOccupied, wlTotal } = chart.stats
  if (confirmedOccupied < confirmedTotal) return { status: 'CONFIRMED', left: confirmedTotal - confirmedOccupied }
  if (racOccupied < racTotal) return { status: 'RAC', racPosition: racOccupied + 1 }
  if (wlOccupied < wlTotal) return { status: 'WAITLIST', wlPosition: wlOccupied + 1 }
  return { status: 'FULL' }
}

const PLACE_KEYS = ['status', 'berthNumber', 'berthType', 'racPosition', 'wlPosition']
const samePlace = (a, b) => PLACE_KEYS.every((key) => a[key] === b[key])

function withPlace(ticket, place) {
  const next = { ...ticket, id: place.id }
  for (const key of PLACE_KEYS) {
    if (place[key] === undefined) delete next[key]
    else next[key] = place[key]
  }
  return next
}

// Updates tickets to where the chart says they are now. A ticket the chart does
// not know by id is looked up by PNR, since ids change when the API restarts.
// Returns the same array when nothing changed, and the tickets that got a
// better status in `moved`.
export async function followTickets(tickets, chart, getTicket) {
  const byId = new Map([...chart.confirmed, ...chart.rac, ...chart.waitlist].map((p) => [p.id, p]))
  const moved = []
  let changed = false

  const next = await Promise.all(tickets.map(async (ticket) => {
    if (ticket.status === 'CANCELLED') return ticket
    let place = byId.get(ticket.id)
    if (!place) {
      try {
        place = await getTicket(ticket.pnr)
      } catch (err) {
        if (err.status !== 404) return ticket
        changed = true
        return { ...ticket, status: 'CANCELLED', was: placeText(ticket) }
      }
    }
    if (samePlace(ticket, place) && ticket.id === place.id) return ticket
    changed = true
    const updated = withPlace(ticket, place)
    if (ticket.status !== place.status) moved.push(updated)
    return updated
  }))
  return { tickets: changed ? next : tickets, moved }
}

export function movedUpText(ticket) {
  return ticket.status === 'CONFIRMED'
    ? `${ticket.name} is confirmed in berth ${ticket.berthNumber}.`
    : `${ticket.name} moved up to ${placeText(ticket)}.`
}
