import { BERTH_TYPE_STYLES } from '../../lib/constants'

export default function ChartLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      {Object.entries(BERTH_TYPE_STYLES).map(([type, style]) => (
        <div key={type} className="flex items-center gap-1.5">
          <span className={`w-3 h-3 rounded-sm ${style.bg} border ${style.border}`} />
          <span className="text-xs text-slate-500">{style.label}</span>
        </div>
      ))}
      <div className="flex items-center gap-1.5">
        <span className="w-3 h-3 rounded-sm border border-dashed border-surface-300 bg-surface-50" />
        <span className="text-xs text-slate-500">Available</span>
      </div>
    </div>
  )
}
