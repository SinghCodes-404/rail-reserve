// Berth layout constants matching C++ engine (confirmed_list.h)
// Berths 1-8: LOWER, 9-16: MIDDLE, 17-24: UPPER, 25-32: LOWER
// Berths 33-40: SIDE_LOWER (RAC slots, excluded from confirmed chart)

export const CAPACITY = {
  confirmed: 32,
  rac: 18,
  waitlist: 10,
}

// Maps 8 compartment bays to their 4 berth numbers
// Each bay: Upper (top) / Middle / Lower-A / Lower-B (bottom)
export const COMPARTMENT_MAP = [
  { bay: 1, upper: 17, middle: 9,  lowerA: 1, lowerB: 25 },
  { bay: 2, upper: 18, middle: 10, lowerA: 2, lowerB: 26 },
  { bay: 3, upper: 19, middle: 11, lowerA: 3, lowerB: 27 },
  { bay: 4, upper: 20, middle: 12, lowerA: 4, lowerB: 28 },
  { bay: 5, upper: 21, middle: 13, lowerA: 5, lowerB: 29 },
  { bay: 6, upper: 22, middle: 14, lowerA: 6, lowerB: 30 },
  { bay: 7, upper: 23, middle: 15, lowerA: 7, lowerB: 31 },
  { bay: 8, upper: 24, middle: 16, lowerA: 8, lowerB: 32 },
]

export const BERTH_TYPE_STYLES = {
  LOWER:  { bg: 'bg-blue-50',   border: 'border-blue-200',   text: 'text-blue-700',   dot: 'bg-blue-500',   label: 'Lower' },
  MIDDLE: { bg: 'bg-violet-50', border: 'border-violet-200', text: 'text-violet-700', dot: 'bg-violet-500', label: 'Middle' },
  UPPER:  { bg: 'bg-amber-50',  border: 'border-amber-200',  text: 'text-amber-700',  dot: 'bg-amber-500',  label: 'Upper' },
}

export const STATUS_STYLES = {
  CONFIRMED: {
    bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700',
    dot: 'bg-emerald-500', badge: 'Confirmed',
  },
  RAC: {
    bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-700',
    dot: 'bg-amber-500', badge: 'RAC',
  },
  WAITLIST: {
    bg: 'bg-rose-50', border: 'border-rose-200', text: 'text-rose-700',
    dot: 'bg-rose-500', badge: 'Waitlist',
  },
  CANCELLED: {
    bg: 'bg-slate-50', border: 'border-slate-200', text: 'text-slate-500',
    dot: 'bg-slate-400', badge: 'Cancelled',
  },
}

// Build a lookup map from berth number → { type, bay, position }
export function buildBerthLookup(confirmedArray) {
  const lookup = {}
  for (const berth of confirmedArray) {
    lookup[berth.berthNumber] = berth
  }
  return lookup
}
