import { useEffect, useState } from 'react'
import { useRail } from '../rail'

export default function Notice() {
  const { notice } = useRail()
  const [dismissed, setDismissed] = useState(null)

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setDismissed(notice.key), 7000)
    return () => clearTimeout(timer)
  }, [notice])

  return (
    <div className="notice" role="status">
      {notice && dismissed !== notice.key && <p key={notice.key}>{notice.text}</p>}
    </div>
  )
}
