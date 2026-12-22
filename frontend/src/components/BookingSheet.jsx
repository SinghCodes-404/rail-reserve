import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useRail } from '../rail'
import { BERTH_TYPES, freeByType, lower, nextPlace, titleCase } from '../lib/tickets'
import Dialog from './Dialog'
import Ticket from './Ticket'

// `start` holds what was picked on the coach: a berth, a berth type or nothing.
export default function BookingSheet({ start, onClose }) {
  const { chart, book } = useRail()
  const [berth, setBerth] = useState(start.berth ?? null)
  const [form, setForm] = useState({ name: '', age: '', gender: '', preference: start.type ?? 'LOWER' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [ticket, setTicket] = useState(null)

  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value })
  const next = nextPlace(chart)
  const free = freeByType(chart)
  const choosing = next.status === 'CONFIRMED' && !berth
  const lowerFirst = choosing && form.preference !== 'LOWER' && free.LOWER > 0 && (form.gender === 'F' || Number(form.age) >= 60)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      setTicket(await book({
        ...form,
        age: Number(form.age),
        preference: berth?.berthType ?? form.preference,
        berthNumber: berth?.berthNumber,
      }))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (ticket) {
    const taken = berth && ticket.berthNumber !== berth.berthNumber
    return (
      <Dialog onClose={onClose} label="Your ticket" className="sheet">
        <h2>{booked(ticket)}</h2>
        {taken && <p>Berth {berth.berthNumber} had just been taken, so you got the next best place.</p>}
        {ticket.status !== 'CONFIRMED' && <p>Your ticket moves up by itself when someone ahead of you cancels.</p>}
        <div className="printer"><Ticket ticket={ticket} print /></div>
        <div className="actions">
          <Link className="button plain" to="/bookings">My bookings</Link>
          <button onClick={onClose} autoFocus>Done</button>
        </div>
      </Dialog>
    )
  }

  return (
    <Dialog onClose={onClose} label="Book a ticket" className="sheet">
      <div className="sheet-top">
        <h2>{berth ? `Berth ${berth.berthNumber}, ${lower(berth.berthType)}` : 'Book a ticket'}</h2>
        <button className="link" onClick={onClose}>Close</button>
      </div>
      <p>Night Mail, New Delhi to Mumbai Central, 21:30</p>
      <form onSubmit={submit}>
        <label>Passenger name
          <input name="name" value={form.name} onChange={set} minLength="2" maxLength="50" autoComplete="name" required />
        </label>
        <div className="pair">
          <label>Age
            <input name="age" type="number" inputMode="numeric" min="1" max="120" value={form.age} onChange={set} required />
          </label>
          <fieldset>
            <legend>Gender</legend>
            <div className="choice">
              {[['F', 'Female'], ['M', 'Male']].map(([value, text]) => (
                <label key={value}><input type="radio" name="gender" value={value} checked={form.gender === value} onChange={set} required /><span>{text}</span></label>
              ))}
            </div>
          </fieldset>
        </div>
        {choosing && (
          <fieldset>
            <legend>Berth</legend>
            <div className="choice">
              {BERTH_TYPES.map((type) => (
                <label key={type}>
                  <input type="radio" name="preference" value={type} checked={form.preference === type} onChange={set} />
                  <span>{titleCase(type)}<small>{free[type]} free</small></span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {berth && <button type="button" className="link" onClick={() => setBerth(null)}>Let us choose the berth instead</button>}
        {lowerFirst && <p className="hint">Women and passengers aged 60 or over are given a lower berth while there are any. To choose another, pick it on the coach.</p>}
        {next.status === 'RAC' && <p className="hint">All berths are taken. In RAC you are next in line when someone cancels.</p>}
        {next.status === 'WAITLIST' && <p className="hint">All berths and RAC places are taken. You move up when someone cancels.</p>}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="wide" disabled={busy || next.status === 'FULL'}>
          {busy ? 'Booking' : submitText(next, berth)}
        </button>
      </form>
    </Dialog>
  )
}

function submitText(next, berth) {
  if (berth) return `Book berth ${berth.berthNumber}`
  return { CONFIRMED: 'Book ticket', RAC: 'Join RAC', WAITLIST: 'Join the waiting list', FULL: 'The train is full' }[next.status]
}

function booked(ticket) {
  if (ticket.status === 'RAC') return `You are number ${ticket.racPosition} in RAC`
  if (ticket.status === 'WAITLIST') return `You are number ${ticket.wlPosition} on the waiting list`
  return `Berth ${ticket.berthNumber} is yours`
}
