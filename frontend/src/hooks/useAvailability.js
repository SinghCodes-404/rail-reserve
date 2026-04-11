import { useState, useEffect, useCallback, useRef } from 'react'
import { getSummary } from '../api/status'

export function useAvailability(intervalMs = 15000) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const intervalRef = useRef(null)

  const fetch = useCallback(async () => {
    try {
      const result = await getSummary()
      setData(result)
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetch()
    intervalRef.current = setInterval(fetch, intervalMs)
    return () => clearInterval(intervalRef.current)
  }, [fetch, intervalMs])

  return { data, loading, error, refetch: fetch }
}
