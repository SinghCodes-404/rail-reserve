import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getTicket } from '../api'
import CancelButton from '../components/CancelButton'
import Flaps from '../components/Flaps'
import Ticket from '../components/Ticket'
import { placeText } from '../lib/tickets'

export default function FindTicket() {
  const { pnr = '' } = useParams()
  return <Search key={pnr} pnr={/^\d{6}$/.test(pnr) ? pnr : ''} />
}

function Search({ pnr }) {
  const navigate = useNavigate()
  const [typed, setTyped] = useState(pnr)
  const [result, setResult] = useState(null) // { ticket } or { error }

  useEffect(() => {
    if (!pnr) return
    let current = true
    getTicket(pnr).then(
      (ticket) => current && setResult({ ticket }),
      (err) => current && setResult({ error: err.status === 404 ? 'No ticket has this PNR.' : err.message, missing: err.status === 404 }),
    )
    return () => { current = false }
  }, [pnr])

  function submit(e) {
    e.preventDefault()
    if (typed.length === 6) navigate(`/ticket/${typed}`)
  }

  const ticket = result?.ticket
  const lines = ticket
    ? [['Passenger', ticket.name], ['Place', placeText(ticket)], ['Status', { CONFIRMED: 'Confirmed', RAC: 'Waiting for berth', WAITLIST: 'Waiting for RAC', CANCELLED: 'Cancelled' }[ticket.status]]]
    : [['Train', 'Night Mail'], ['To', 'Mumbai Central'], ['Status', result?.missing ? 'Not found' : pnr && !result ? 'Looking' : 'Leaves 21:30']]

  return (
    <section className="hall">
      <h1>Find a ticket</h1>
      <div className="board">
        <form onSubmit={submit}>
          <label htmlFor="pnr">PNR</label>
          <div className="pnr-input">
            <input
              id="pnr" inputMode="numeric" autoComplete="off" maxLength="6" value={typed}
              onChange={(e) => setTyped(e.target.value.replace(/\D/g, ''))}
              autoFocus={!pnr}
            />
            <span className="flaps" aria-hidden="true">
              {Array.from({ length: 6 }, (_, i) => <i key={i} className={i === typed.length ? 'cursor' : ''}><span key={typed[i]}>{typed[i] ?? ''}</span></i>)}
            </span>
          </div>
          <button disabled={typed.length < 6}>Find</button>
        </form>
        <dl>
          {lines.map(([label, text], i) => (
            <div key={i}><dt>{label}</dt><dd><Flaps text={text} length={17} /></dd></div>
          ))}
        </dl>
      </div>
      <div className="found">
        {result?.error && <p role="alert">{result.error} {result.missing && 'Check the six digits on your ticket.'}</p>}
        {!pnr && <p>The PNR is the six-digit number on your ticket.</p>}
        {ticket && (
          <>
            <Ticket ticket={ticket} />
            {ticket.status !== 'CANCELLED' && <CancelButton ticket={ticket} onCancelled={(t) => setResult({ ticket: t })} />}
          </>
        )}
      </div>
    </section>
  )
}
