import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '../../lib/cn'

export default function AvailabilityPill({ data, loading }) {
  const [expanded, setExpanded] = useState(false)

  if (loading) {
    return (
      <div className="flex items-center gap-1.5 px-3 py-1.5 bg-surface-100 rounded-full">
        <span className="w-1.5 h-1.5 rounded-full bg-surface-300 animate-pulse" />
        <span className="text-xs text-slate-400">Loading...</span>
      </div>
    )
  }

  if (!data) return null

  const available = data.availableBerths ?? 0

  return (
    <div className="relative">
      <button
        onMouseEnter={() => setExpanded(true)}
        onMouseLeave={() => setExpanded(false)}
        className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 rounded-full transition-colors duration-150 cursor-default"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        <span className="text-xs font-semibold text-emerald-700">{available} berths free</span>
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full mt-2 bg-white rounded-xl shadow-elevated border border-surface-200 p-3 min-w-44 z-50"
          >
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Availability</p>
            <div className="space-y-1.5">
              <Row dot="bg-emerald-500" label="Confirmed" value={`${available}/32`} />
              <Row dot="bg-amber-500" label="RAC" value={`${data.racOccupied ?? 0}/${data.racTotal ?? 18}`} />
              <Row dot="bg-rose-500" label="Waitlist" value={`${data.wlOccupied ?? 0}/${data.wlTotal ?? 10}`} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Row({ dot, label, value }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-1.5">
        <span className={cn('w-1.5 h-1.5 rounded-full', dot)} />
        <span className="text-xs text-slate-600">{label}</span>
      </div>
      <span className="text-xs font-semibold text-slate-800 font-mono">{value}</span>
    </div>
  )
}
