import { useEffect, useRef } from 'react'

// A native modal dialog: focus is kept inside and Escape closes it.
export default function Dialog({ onClose, label, className = '', children }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    dialog.querySelector('input')?.focus() // otherwise the close button gets it
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      className={className}
      aria-label={label}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onMouseDown={(e) => { if (e.target === ref.current) onClose() }}
    >
      <div className="dialog-body">{children}</div>
    </dialog>
  )
}
