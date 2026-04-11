import { motion, AnimatePresence } from 'framer-motion'
import { Check } from 'lucide-react'
import { cn } from '../../lib/cn'

export default function RadioCardGroup({ label, options, value, onChange, columns = 3, error }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && <p className="text-sm font-medium text-slate-700">{label}</p>}
      <div className={cn('grid gap-3', columns === 2 ? 'grid-cols-2' : columns === 3 ? 'grid-cols-3' : 'grid-cols-1')}>
        {options.map((opt) => {
          const selected = value === opt.value
          return (
            <motion.button
              key={opt.value}
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => onChange(opt.value)}
              className={cn(
                'relative flex flex-col items-start gap-1 p-4 rounded-xl border text-left transition-all duration-150 cursor-pointer',
                selected
                  ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-500/20'
                  : 'border-surface-200 bg-white hover:border-brand-300 hover:bg-brand-50/30'
              )}
            >
              {opt.icon && (
                <span className={cn('text-lg mb-0.5', selected ? 'text-brand-600' : 'text-slate-500')}>
                  {opt.icon}
                </span>
              )}
              <span className={cn('text-sm font-semibold', selected ? 'text-brand-700' : 'text-slate-800')}>
                {opt.label}
              </span>
              {opt.description && (
                <span className="text-xs text-slate-500 leading-relaxed">{opt.description}</span>
              )}
              {opt.badge && (
                <span className="mt-1 inline-flex items-center px-2 py-0.5 bg-emerald-100 text-emerald-700 text-xs font-medium rounded-full">
                  {opt.badge}
                </span>
              )}
              <AnimatePresence>
                {selected && (
                  <motion.span
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0, opacity: 0 }}
                    transition={{ type: 'spring', damping: 18, stiffness: 350 }}
                    className="absolute top-2.5 right-2.5 w-5 h-5 bg-brand-500 rounded-full flex items-center justify-center"
                  >
                    <Check size={12} className="text-white" strokeWidth={3} />
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          )
        })}
      </div>
      {error && <p className="text-xs text-rose-600">{error}</p>}
    </div>
  )
}
