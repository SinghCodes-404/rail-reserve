import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import BookingSheet from '../components/BookingSheet'
import CancelButton from '../components/CancelButton'
import Coach from '../components/Coach'
import Dialog from '../components/Dialog'
import Platform from '../components/Platform'
import Ticket from '../components/Ticket'
import { reducedMotion } from '../lib/motion'
import { useMoves } from '../lib/useMoves'
import { BERTH_TYPES, freeByType, nextPlace, titleCase } from '../lib/tickets'
import { useRail } from '../rail'

// The train pulls in once every time the site is loaded, not on every visit to
// this page. It waits for the chart, so nobody misses it while loading.
let arrived = false

function useArrival(ready) {
  const [arriving, setArriving] = useState(() => !arrived && !reducedMotion())
  useEffect(() => {
    if (!arriving || !ready) return
    const timer = setTimeout(() => {
      arrived = true
      setArriving(false)
    }, 6200)
    return () => clearTimeout(timer)
  }, [arriving, ready])
  if (!arriving) return 'station'
  return ready ? 'arriving' : 'away'
}

export default function Home() {
  const { chart, error, tickets, refresh } = useRail()
  const [type, setType] = useState(null)
  const [booking, setBooking] = useState(null)
  const [openId, setOpenId] = useState(null)
  const scene = useRef(null)
  useMoves(scene)
  const train = useArrival(chart !== null || error !== '')

  const mine = new Set(tickets.map((t) => t.id))
  const next = chart && nextPlace(chart)
  const free = freeByType(chart)
  const hasBerths = next?.status === 'CONFIRMED'
  const opened = tickets.find((t) => t.id === openId)
  const close = () => setOpenId(null)

  return (
    <>
      <section className="journey">
        <div>
          <h1>New Delhi to Mumbai Central</h1>
          <p>Night Mail, sleeper coach S1. Leaves 21:30, arrives 14:10 the next day.</p>
        </div>
        <div className="offer">
          {chart && <p><b>{headline(next)}</b>{subline(next)}</p>}
          <Link className="button plain" to="/demo">Watch a live demo</Link>
          <button onClick={() => setBooking({ type })} disabled={!chart || next.status === 'FULL'}>Book a ticket</button>
        </div>
      </section>

      {error && (
        <p className="error banner" role="alert">{error} <button className="link" onClick={refresh}>Try again</button></p>
      )}

      <section className="station" ref={scene}>
        {hasBerths && (
          <div className="types" role="group" aria-label="Show berths by type">
            {BERTH_TYPES.map((t) => (
              <button key={t} aria-pressed={type === t} onClick={() => setType(type === t ? null : t)}>
                {titleCase(t)} <span>{free[t]}</span>
              </button>
            ))}
          </div>
        )}
        <Coach train={train} chart={chart} mine={mine} type={hasBerths ? type : null} onPick={(berth) => setBooking({ berth })} onOpen={setOpenId} />
        <Platform chart={chart} mine={mine} onOpen={setOpenId} />
      </section>

      {booking && <BookingSheet start={booking} onClose={() => setBooking(null)} />}
      {opened && (
        <Dialog onClose={close} label={`${opened.name}'s ticket`} className="sheet">
          <div className="sheet-top">
            <h2>Your ticket</h2>
            <button className="link" onClick={close}>Close</button>
          </div>
          <div className="opened"><Ticket ticket={opened} /></div>
          <CancelButton ticket={opened} onCancelled={close} />
        </Dialog>
      )}
    </>
  )
}

function headline(next) {
  if (next.status === 'CONFIRMED') return next.left === 1 ? '1 berth free' : `${next.left} berths free`
  if (next.status === 'FULL') return 'Fully booked'
  return 'Berths are full'
}

function subline(next) {
  return {
    CONFIRMED: 'Pick one on the coach',
    RAC: `Next ticket is RAC ${next.racPosition}`,
    WAITLIST: `Next ticket is waiting list ${next.wlPosition}`,
    FULL: 'Check back if someone cancels',
  }[next.status]
}
