import { AnimatePresence, motion } from 'framer-motion'
import { cn } from '../../lib/cn'

export default function Input({
  label,
  error,
  hint,
  required,
  className,
  containerClassName,
  ...props
}) {
  return (
    <div className={cn('flex flex-col gap-1.5', containerClassName)}>
      {label && (
        <label className="text-sm font-medium text-slate-700">
          {label}
          {required && <span className="text-rose-500 ml-0.5">*</span>}
        </label>
      )}
      <input
        className={cn(
          'h-11 rounded-xl border px-4 text-sm transition-all duration-150 outline-none w-full',
          'bg-white placeholder:text-slate-400',
          'focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20',
          error
            ? 'border-rose-400 ring-2 ring-rose-400/20 bg-rose-50/30'
            : 'border-surface-200 hover:border-surface-300',
          props.disabled && 'bg-surface-100 text-slate-400 cursor-not-allowed',
          className
        )}
        {...props}
      />
      <AnimatePresence>
        {error && (
          <motion.p
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.15 }}
            className="text-xs text-rose-600 overflow-hidden"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
      {hint && !error && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  )
}
