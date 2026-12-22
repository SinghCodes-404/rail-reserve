import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as api from './api'
import { followTickets, movedUpText, placeText } from './lib/tickets'
import { RailContext } from './rail'

const STORAGE_KEY = 'rail-reserve-tickets'
const REFRESH_MS = 10000

function loadTickets() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

export function RailProvider({ children }) {
  const [chart, setChart] = useState(null)
  const [error, setError] = useState('')
  const [tickets, setTickets] = useState(loadTickets)
  const [notice, setNotice] = useState(null)
  const ticketsRef = useRef(tickets)

  const keep = useCallback((next) => {
    ticketsRef.current = next
    setTickets(next)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Private mode or full storage: the tickets last until the tab closes.
    }
  }, [])

  const say = useCallback((text) => setNotice({ text, key: Date.now() }), [])

  // Loads the chart and brings the tickets kept in this browser up to date.
  const refresh = useCallback(async () => {
    try {
      const next = await api.getChart()
      const seen = ticketsRef.current
      const { tickets: followed, moved } = await followTickets(seen, next, api.getTicket)
      setChart(next)
      setError('')
      // Skip if a booking or cancellation changed the list in the meantime.
      if (ticketsRef.current === seen && followed !== seen) {
        keep(followed)
        if (moved.length > 0) say(moved.map(movedUpText).join(' '))
      }
    } catch (err) {
      setError(err.message)
    }
  }, [keep, say])

  useEffect(() => {
    const first = setTimeout(refresh, 0)
    const timer = setInterval(() => { if (!document.hidden) refresh() }, REFRESH_MS)
    return () => { clearTimeout(first); clearInterval(timer) }
  }, [refresh])

  const book = useCallback(async (details) => {
    const ticket = await api.bookTicket(details)
    keep([ticket, ...ticketsRef.current])
    refresh()
    return ticket
  }, [keep, refresh])

  const cancel = useCallback(async (ticket) => {
    await api.cancelTicket(ticket.pnr)
    const cancelled = { ...ticket, status: 'CANCELLED', was: placeText(ticket) }
    const known = ticketsRef.current.some((t) => t.pnr === ticket.pnr)
    if (known) keep(ticketsRef.current.map((t) => (t.pnr === ticket.pnr ? cancelled : t)))
    say(`${ticket.name}'s ticket is cancelled.`)
    refresh()
    return cancelled
  }, [keep, refresh, say])

  const forget = useCallback((pnr) => {
    keep(ticketsRef.current.filter((t) => t.pnr !== pnr))
  }, [keep])

  const fill = useCallback(async () => {
    const { tickets: mine } = await api.fillTrain()
    keep(mine)
    await refresh()
    say('The train is full. Three of the tickets are yours, see My bookings.')
  }, [keep, refresh, say])

  const empty = useCallback(async () => {
    await api.emptyTrain()
    keep([])
    await refresh()
    say('The train is empty.')
  }, [keep, refresh, say])

  const value = useMemo(
    () => ({ chart, error, tickets, notice, book, cancel, forget, fill, empty, refresh }),
    [chart, error, tickets, notice, book, cancel, forget, fill, empty, refresh],
  )
  return <RailContext value={value}>{children}</RailContext>
}
