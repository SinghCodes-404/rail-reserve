import { useState, useCallback } from 'react'

const KEY = 'railway_booking_history'

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function save(items) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items))
  } catch {
    // Storage full or unavailable
  }
}

export function useBookingHistory() {
  const [history, setHistory] = useState(load)

  const addBooking = useCallback((booking) => {
    setHistory((prev) => {
      const next = [{ ...booking, bookedAt: new Date().toISOString() }, ...prev]
      save(next)
      return next
    })
  }, [])

  const removeBooking = useCallback((pnr) => {
    setHistory((prev) => {
      const next = prev.filter((b) => b.pnr !== pnr)
      save(next)
      return next
    })
  }, [])

  const clearHistory = useCallback(() => {
    save([])
    setHistory([])
  }, [])

  return { history, addBooking, removeBooking, clearHistory }
}
