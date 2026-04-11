import { cn } from '../../lib/cn'

export default function Skeleton({ className, ...props }) {
  return (
    <div
      className={cn('skeleton-shimmer rounded-lg', className)}
      {...props}
    />
  )
}

export function SkeletonCard({ lines = 3 }) {
  return (
    <div className="bg-white rounded-2xl shadow-soft border border-surface-200/60 p-6 space-y-3">
      <Skeleton className="h-5 w-2/5" />
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className={cn('h-4', i === lines - 1 ? 'w-3/5' : 'w-full')} />
      ))}
    </div>
  )
}

export function SkeletonStatCard() {
  return (
    <div className="bg-white rounded-2xl shadow-soft border border-surface-200/60 p-6">
      <div className="flex items-center gap-4">
        <Skeleton className="w-16 h-16 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-8 w-20" />
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-3 w-16" />
        </div>
      </div>
    </div>
  )
}

export function SkeletonBerthGrid() {
  return (
    <div className="bg-white rounded-2xl shadow-soft border border-surface-200/60 p-6">
      <Skeleton className="h-6 w-40 mb-4" />
      <div className="grid grid-cols-4 md:grid-cols-8 gap-2">
        {Array.from({ length: 8 }).map((_, bay) => (
          <div key={bay} className="space-y-1.5">
            <Skeleton className="h-3 w-10 mx-auto" />
            {[0,1,2,3].map(row => (
              <Skeleton key={row} className="h-10 rounded-lg" />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export function SkeletonTicketCard() {
  return (
    <div className="bg-white rounded-2xl shadow-soft border border-surface-200/60 overflow-hidden">
      <Skeleton className="h-20 w-full rounded-none" />
      <div className="p-6 space-y-4">
        <Skeleton className="h-6 w-3/5" />
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-4" />
          <Skeleton className="h-4" />
          <Skeleton className="h-4" />
          <Skeleton className="h-4" />
        </div>
        <Skeleton className="h-10 w-full mt-2" />
      </div>
    </div>
  )
}
