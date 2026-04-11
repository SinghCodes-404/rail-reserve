import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { modalOverlay, modalPanel } from '../../lib/animations'
import { cn } from '../../lib/cn'

export default function Modal({ open, onClose, title, children, className }) {
  // Close on Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose?.() }
    if (open) document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [open, onClose])

  // Prevent body scroll
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            {...modalOverlay}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            {...modalPanel}
            className={cn(
              'relative bg-white rounded-2xl shadow-elevated w-full max-w-md p-6',
              className
            )}
          >
            {(title || onClose) && (
              <div className="flex items-center justify-between mb-5">
                {title && <h2 className="text-lg font-semibold text-slate-900">{title}</h2>}
                {onClose && (
                  <button
                    onClick={onClose}
                    className="p-1.5 rounded-lg hover:bg-surface-100 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    <X size={18} />
                  </button>
                )}
              </div>
            )}
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  )
}
