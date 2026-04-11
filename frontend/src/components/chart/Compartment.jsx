import { motion } from 'framer-motion'
import BerthCell from './BerthCell'

// bayData: { bay, upper, middle, lowerA, lowerB }
// berthMap: { [berthNumber]: berthObject }
export default function Compartment({ bayData, berthMap, bayDelay = 0 }) {
  const { bay, upper, middle, lowerA, lowerB } = bayData

  const berths = [
    berthMap[upper]  ?? { berthNumber: upper,  berthType: 'UPPER',  occupied: false },
    berthMap[middle] ?? { berthNumber: middle, berthType: 'MIDDLE', occupied: false },
    berthMap[lowerA] ?? { berthNumber: lowerA, berthType: 'LOWER',  occupied: false },
    berthMap[lowerB] ?? { berthNumber: lowerB, berthType: 'LOWER',  occupied: false },
  ]

  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: bayDelay, duration: 0.22, ease: 'easeOut' }}
      className="flex flex-col gap-1.5 min-w-[100px]"
    >
      <p className="text-[9px] font-semibold text-center text-slate-400 uppercase tracking-wider mb-0.5">Bay {bay}</p>
      {berths.map((berth, i) => (
        <BerthCell key={berth.berthNumber} berth={berth} delay={bayDelay + i * 0.03} />
      ))}
    </motion.div>
  )
}
