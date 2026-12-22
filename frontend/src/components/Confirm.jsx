import { useState } from 'react'
import Dialog from './Dialog'

export default function Confirm({ title, children, action, keep = 'Go back', onConfirm, onClose }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function confirm() {
    setBusy(true)
    try {
      await onConfirm()
      onClose()
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <Dialog onClose={onClose} label={title} className="confirm">
      <h2>{title}</h2>
      <p>{children}</p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions">
        <button className="plain" onClick={onClose}>{keep}</button>
        <button className="danger" onClick={confirm} disabled={busy}>{action}</button>
      </div>
    </Dialog>
  )
}
