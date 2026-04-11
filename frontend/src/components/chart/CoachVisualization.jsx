import { Train } from 'lucide-react'
import Compartment from './Compartment'
import { COMPARTMENT_MAP } from '../../lib/constants'

export default function CoachVisualization({ confirmedBerths }) {
  // Build lookup map: berthNumber → berth object (occupied or not)
  const berthMap = {}
  for (const berth of (confirmedBerths ?? [])) {
    berthMap[berth.berthNumber] = berth
  }

  return (
    <div className="bg-white rounded-2xl shadow-soft border border-surface-200/60 overflow-hidden">
      {/* Coach header */}
      <div className="flex items-center gap-2 px-5 py-3 bg-surface-50 border-b border-surface-200">
        <Train size={16} className="text-brand-500" />
        <span className="text-sm font-semibold text-slate-700">Coach S1 — Sleeper</span>
        <span className="text-xs text-slate-400 ml-auto">32 confirmed berths</span>
      </div>

      {/* Berth tier labels */}
      <div className="flex items-center gap-2 px-5 pt-3 pb-1">
        <div className="flex flex-col gap-1.5 shrink-0 w-10 items-end pr-2">
          <span className="h-10 flex items-center text-[9px] text-slate-400 font-medium">UPPER</span>
          <span className="h-10 flex items-center text-[9px] text-slate-400 font-medium">MID</span>
          <span className="h-10 flex items-center text-[9px] text-slate-400 font-medium">LWR</span>
          <span className="h-10 flex items-center text-[9px] text-slate-400 font-medium">LWR</span>
        </div>

        {/* Scrollable compartment grid */}
        <div className="overflow-x-auto pb-2">
          <div className="flex gap-2" style={{ minWidth: 'max-content' }}>
            {COMPARTMENT_MAP.map((bayData, i) => (
              <div key={bayData.bay} className="flex gap-1">
                <Compartment berthMap={berthMap} bayData={bayData} bayDelay={i * 0.05} />
                {/* Bay separator */}
                {i < COMPARTMENT_MAP.length - 1 && (
                  <div className="w-px bg-surface-200 my-6 rounded-full" />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className="text-[10px] text-center text-slate-300 pb-3 md:hidden">← Swipe to see all bays →</p>
    </div>
  )
}
