import { useEffect, useState } from 'react'

export default function ProgressRing({ value = 0, size = 64, strokeWidth = 6, color = '#10b981', trackColor = '#f1f3f9', label }) {
  const [displayValue, setDisplayValue] = useState(0)
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius

  useEffect(() => {
    // Animate to value
    const timer = setTimeout(() => setDisplayValue(value), 50)
    return () => clearTimeout(timer)
  }, [value])

  const progress = Math.min(Math.max(displayValue, 0), 100)
  const offset = circumference - (progress / 100) * circumference

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke={trackColor} strokeWidth={strokeWidth} />
        <circle
          cx={size/2} cy={size/2} r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.8s ease-out' }}
        />
      </svg>
      {label && (
        <span className="absolute text-xs font-bold text-slate-700">{label}</span>
      )}
    </div>
  )
}
