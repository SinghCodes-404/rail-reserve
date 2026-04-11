import { NavLink, useLocation } from 'react-router-dom'
import { LayoutDashboard, Ticket, Search, LayoutList, History } from 'lucide-react'
import { cn } from '../../lib/cn'

const TABS = [
  { to: '/',        label: 'Home',   icon: LayoutDashboard },
  { to: '/book',    label: 'Book',   icon: Ticket },
  { to: '/status',  label: 'Status', icon: Search },
  { to: '/chart',   label: 'Chart',  icon: LayoutList },
  { to: '/history', label: 'History',icon: History },
]

export default function MobileNav() {
  const location = useLocation()

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-surface-200">
      <div className="flex">
        {TABS.map(({ to, label, icon: Icon }) => {
          const active = to === '/' ? location.pathname === '/' : location.pathname.startsWith(to)
          return (
            <NavLink
              key={to}
              to={to}
              className="flex-1 flex flex-col items-center justify-center py-2 gap-0.5 transition-colors duration-150"
            >
              <Icon
                size={20}
                className={cn(active ? 'text-brand-500' : 'text-slate-400')}
                strokeWidth={active ? 2.5 : 1.8}
              />
              <span className={cn('text-[10px] font-medium', active ? 'text-brand-600' : 'text-slate-400')}>
                {label}
              </span>
            </NavLink>
          )
        })}
      </div>
    </nav>
  )
}
