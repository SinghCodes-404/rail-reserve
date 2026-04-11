import { cn } from '../../lib/cn'

export default function Card({ className, hoverable = false, children, ...props }) {
  return (
    <div
      className={cn(
        'bg-white rounded-2xl shadow-soft border border-surface-200/60 p-6',
        hoverable && 'hover:shadow-medium transition-shadow duration-200 cursor-pointer',
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}
