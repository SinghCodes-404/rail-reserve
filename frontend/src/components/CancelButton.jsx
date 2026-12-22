import { useState } from 'react'
import { useRail } from '../rail'
import { lower, placeText } from '../lib/tickets'
import Confirm from './Confirm'

// Cancel button with its confirmation. `onCancelled` gets the cancelled ticket.
export default function CancelButton({ ticket, onCancelled }) {
  const { cancel } = useRail()
  const [asking, setAsking] = useState(false)
  const place = placeText(ticket)

  return (
    <>
      <button className="plain" onClick={() => setAsking(true)}>Cancel ticket</button>
      {asking && (
        <Confirm
          title={`Cancel ${ticket.name}'s ticket?`}
          action="Cancel ticket"
          keep="Keep ticket"
          onConfirm={async () => {
            const cancelled = await cancel(ticket)
            onCancelled?.(cancelled)
          }}
          onClose={() => setAsking(false)}
        >
          You give up {place.startsWith('RAC') ? place : lower(place)}, and it goes to the next passenger in line. This cannot be undone.
        </Confirm>
      )}
    </>
  )
}
