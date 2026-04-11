import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '../../lib/cn'
import { BERTH_TYPE_STYLES } from '../../lib/constants'

export default function BerthCell({ berth, delay = 0 }) {
  const [hover, setHover] = useState(false)
  const navigate = useNavigate()

  if (!berth) return <div className="h-10 rounded-lg skeleton-shimmer" />

  const style = BERTH_TYPE_STYLES[berth.berthType] || BERTH_TYPE_STYLES.LOWER

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.2, ease: 'easeOut' }}
      className="relative"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div
        onClick={() => berth.occupied && navigate(`/status?pnr=${berth.pnr}`)}
        className={cn(
          'h-10 rounded-lg border px-2 py-1 transition-all duration-150 select-none',
          berth.occupied
            ? cn(style.bg, style.border, 'cursor-pointer hover:shadow-medium hover:scale-[1.02]')
            : 'bg-surface-50 border-dashed border-surface-200 cursor-default'
        )}
      >
        <div className="flex items-center justify-between h-full gap-1">
          <span className={cn('text-[10px] font-bold font-mono', berth.occupied ? style.text : 'text-slate-300')}>
            {berth.berthNumber}
          </span>
          {berth.occupied ? (
            <span className="text-[10px] font-medium text-slate-600 truncate max-w-[56px]">
              {berth.name?.split(' ')[0]}
            </span>
          ) : (
            <span className="text-[9px] text-slate-300">free</span>
          )}
        </div>
      </div>

      {/* Hover tooltip */}
      <AnimatePresence>
        {hover && berth.occupied && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.95 }}
            transition={{ duration: 0.12 }}
            className="absolute z-30 bottom-full left-1/2 -translate-x-1/2 mb-2 w-44 bg-white rounded-xl shadow-elevated border border-surface-200 p-3 pointer-events-none"
          >
            <p className="font-semibold text-xs text-slate-900 mb-1">{berth.name}</p>
            <div className="space-y-0.5 text-[10px] text-slate-500">
              <p>Age {berth.age} · {berth.gender === 'M' ? 'Male' : 'Female'}</p>
              <p className="font-mono text-slate-400">{berth.pnr}</p>
              <p className={cn('font-medium mt-1', style.text)}>Berth #{berth.berthNumber} — {berth.berthType?.toLowerCase()}</p>
            </div>
            <p className="text-[9px] text-brand-500 mt-1.5">Click to view ticket</p>
            {/* Arrow */}
            <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-white" />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
