import { createContext, useContext, useState, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle, XCircle, Info, AlertTriangle, ArrowUpCircle, X } from 'lucide-react'
import { toastVariants } from '../lib/animations'
import { cn } from '../lib/cn'

const ToastContext = createContext(null)

const ICONS = {
  success:   CheckCircle,
  error:     XCircle,
  info:      Info,
  warning:   AlertTriangle,
  promotion: ArrowUpCircle,
}

const STYLES = {
  success:   { icon: 'text-emerald-500', border: 'border-l-emerald-500', bg: 'bg-white' },
  error:     { icon: 'text-rose-500',    border: 'border-l-rose-500',    bg: 'bg-white' },
  info:      { icon: 'text-brand-500',   border: 'border-l-brand-500',   bg: 'bg-white' },
  warning:   { icon: 'text-amber-500',   border: 'border-l-amber-500',   bg: 'bg-white' },
  promotion: { icon: 'text-emerald-500', border: 'border-l-emerald-500', bg: 'bg-emerald-50' },
}

const DURATIONS = { success: 5000, error: 8000, info: 5000, warning: 8000, promotion: 7000 }

let nextId = 1

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timers = useRef({})

  const dismiss = useCallback((id) => {
    clearTimeout(timers.current[id])
    delete timers.current[id]
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const addToast = useCallback((message, variant = 'info', { title, action, duration } = {}) => {
    const id = nextId++
    const dur = duration ?? DURATIONS[variant] ?? 5000

    setToasts((prev) => {
      const next = [...prev, { id, message, variant, title, action }]
      return next.slice(-3) // max 3
    })

    if (dur > 0) {
      timers.current[id] = setTimeout(() => dismiss(id), dur)
    }

    return id
  }, [dismiss])

  return (
    <ToastContext.Provider value={{ addToast, dismiss }}>
      {children}
      {createPortal(
        <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-2 w-80 max-sm:bottom-20 max-sm:right-3 max-sm:left-3 max-sm:w-auto">
          <AnimatePresence>
            {toasts.map((toast) => (
              <Toast key={toast.id} {...toast} onDismiss={() => dismiss(toast.id)} />
            ))}
          </AnimatePresence>
        </div>,
        document.body
      )}
    </ToastContext.Provider>
  )
}

function Toast({ id, message, variant, title, action, onDismiss }) {
  const style = STYLES[variant] || STYLES.info
  const Icon = ICONS[variant] || Info

  return (
    <motion.div
      layout
      {...toastVariants}
      className={cn(
        'relative flex items-start gap-3 p-4 rounded-xl shadow-elevated',
        'border border-surface-200 border-l-4',
        style.bg, style.border
      )}
    >
      <Icon size={18} className={cn('mt-0.5 shrink-0', style.icon)} />
      <div className="flex-1 min-w-0">
        {title && <p className="text-sm font-semibold text-slate-900 mb-0.5">{title}</p>}
        <p className="text-sm text-slate-600 leading-snug">{message}</p>
        {action && (
          <button
            onClick={() => { action.onClick(); onDismiss() }}
            className="mt-2 text-xs font-semibold text-brand-600 hover:text-brand-700 hover:underline"
          >
            {action.label}
          </button>
        )}
      </div>
      <button
        onClick={onDismiss}
        className="shrink-0 p-0.5 rounded-md hover:bg-surface-100 text-slate-400 hover:text-slate-600 transition-colors"
      >
        <X size={14} />
      </button>
    </motion.div>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
