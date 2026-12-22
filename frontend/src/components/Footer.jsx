import { useState } from 'react'
import { useRail } from '../rail'
import Confirm from './Confirm'

export default function Footer() {
  const { fill, empty } = useRail()
  const [asking, setAsking] = useState(null)

  return (
    <footer>
      <p>A demo reservation system. No real tickets are sold. <a href="https://github.com/SinghCodes-404/rail-reserve">Source on GitHub</a></p>
      <div>
        <button className="link" onClick={() => setAsking('fill')}>Fill the train</button>
        <button className="link" onClick={() => setAsking('empty')}>Empty the train</button>
      </div>
      {asking === 'fill' && (
        <Confirm title="Fill the train with sample passengers?" action="Fill the train" onConfirm={fill} onClose={() => setAsking(null)}>
          This replaces every booking on the train. You get three of the new tickets to try things with.
        </Confirm>
      )}
      {asking === 'empty' && (
        <Confirm title="Empty the train?" action="Empty the train" onConfirm={empty} onClose={() => setAsking(null)}>
          This removes every booking, including yours.
        </Confirm>
      )}
    </footer>
  )
}
