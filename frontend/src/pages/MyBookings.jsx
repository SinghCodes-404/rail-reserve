import { Link } from 'react-router-dom'
import CancelButton from '../components/CancelButton'
import Ticket from '../components/Ticket'
import { useRail } from '../rail'

export default function MyBookings() {
  const { tickets, forget } = useRail()

  if (tickets.length === 0) {
    return (
      <section className="page empty">
        <div className="blank-ticket" aria-hidden="true"><i /><i /></div>
        <h1>No bookings yet</h1>
        <p>Tickets you book in this browser are kept here.</p>
        <Link className="button" to="/">Pick a berth</Link>
      </section>
    )
  }

  return (
    <section className="page">
      <h1>My bookings</h1>
      <p>Kept in this browser. On another device, use the PNR to find a ticket.</p>
      <ul className="wallet">
        {tickets.map((ticket) => (
          <li key={ticket.pnr}>
            <Ticket ticket={ticket} />
            {ticket.status === 'CANCELLED'
              ? <button className="plain" onClick={() => forget(ticket.pnr)}>Remove</button>
              : <CancelButton ticket={ticket} />}
          </li>
        ))}
      </ul>
    </section>
  )
}
