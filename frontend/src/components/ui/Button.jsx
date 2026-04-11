import { motion } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import { cn } from '../../lib/cn'

const variants = {
  primary:   'bg-brand-500 text-white hover:bg-brand-600 active:bg-brand-700 shadow-soft hover:shadow-medium disabled:bg-brand-200',
  secondary: 'bg-white text-brand-600 border border-brand-200 hover:bg-brand-50 hover:border-brand-300 disabled:opacity-50',
  danger:    'bg-rose-600 text-white hover:bg-rose-700 active:bg-rose-800 shadow-soft hover:shadow-medium disabled:opacity-50',
  ghost:     'bg-transparent text-slate-600 hover:bg-surface-100 hover:text-slate-900 disabled:opacity-50',
  'ghost-danger': 'bg-transparent text-rose-600 hover:bg-rose-50 disabled:opacity-50',
}

const sizes = {
  sm: 'h-9 px-4 text-sm rounded-xl gap-1.5',
  md: 'h-11 px-5 text-sm rounded-xl gap-2',
  lg: 'h-13 px-6 text-base rounded-xl gap-2',
  icon: 'h-9 w-9 rounded-xl',
}

export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  children,
  className,
  ...props
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      transition={{ duration: 0.1 }}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-all duration-150 cursor-pointer',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 focus-visible:ring-offset-2',
        'disabled:cursor-not-allowed select-none',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 className="animate-spin" size={size === 'sm' ? 14 : 16} />
          {children}
        </>
      ) : children}
    </motion.button>
  )
}
