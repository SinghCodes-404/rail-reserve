import { code39 } from '../lib/code39'
import { placeText, titleCase } from '../lib/tickets'

export default function Ticket({ ticket, print = false }) {
  const cancelled = ticket.status === 'CANCELLED'
  const place = cancelled ? ticket.was : placeText(ticket)
  const detail = {
    CONFIRMED: () => `${titleCase(ticket.berthType)}, coach S1`,
    RAC: () => ahead(ticket.racPosition, 'a berth'),
    WAITLIST: () => ahead(ticket.wlPosition, 'RAC'),
    CANCELLED: () => 'No longer valid',
  }[ticket.status]()

  return (
    <article className={`ticket ${ticket.status.toLowerCase()} ${print ? 'print' : ''}`}>
      <div className="paper">
        <div className="main">
          <header><b>Night Mail</b><span>Sleeper</span></header>
          <div className="route">
            <p><b>NDLS</b>New Delhi<span>21:30</span></p>
            <i aria-label="to" />
            <p><b>MMCT</b>Mumbai Central<span>14:10, next day</span></p>
          </div>
          <dl>
            <div><dt>Passenger</dt><dd>{ticket.name}</dd></div>
            <div><dt>Age</dt><dd>{ticket.age}</dd></div>
            <div><dt>Gender</dt><dd>{ticket.gender === 'F' ? 'Female' : 'Male'}</dd></div>
          </dl>
          {cancelled && <strong className="stamp">Cancelled</strong>}
        </div>
        <div className="stub">
          <p className="place" key={place}>{place}</p>
          <p>{detail}</p>
          <Barcode digits={ticket.pnr} />
          <p className="pnr"><span>PNR</span> {ticket.pnr}</p>
        </div>
      </div>
    </article>
  )
}

const ahead = (position, goal) => (position === 1 ? `Next in line for ${goal}` : `${position - 1} ahead of you`)

function Barcode({ digits }) {
  const { bars, width } = code39(digits)
  return (
    <svg className="barcode" viewBox={`0 0 ${width} 20`} preserveAspectRatio="none" aria-hidden="true">
      {bars.map((bar) => <rect key={bar.x} x={bar.x} width={bar.width} height="20" />)}
    </svg>
  )
}
