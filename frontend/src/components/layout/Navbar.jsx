import { NavLink, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Train } from 'lucide-react'
import { cn } from '../../lib/cn'
import AvailabilityPill from '../ui/AvailabilityPill'
import { useAvailability } from '../../hooks/useAvailability'

const NAV_LINKS = [
  { to: '/',        label: 'Dashboard' },
  { to: '/book',    label: 'Book Ticket' },
  { to: '/status',  label: 'PNR Status' },
  { to: '/chart',   label: 'Train Chart' },
  { to: '/history', label: 'History' },
]

export default function Navbar() {
  const location = useLocation()
  const { data, loading } = useAvailability()

  return (
    <nav className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-surface-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-6">
          {/* Brand */}
          <NavLink to="/" className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center">
              <Train size={18} className="text-white" />
            </div>
            <span className="text-lg font-bold text-brand-600 tracking-tight">RailReserve</span>
          </NavLink>

          {/* Nav links — desktop */}
          <div className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((link) => {
              const isActive = link.to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(link.to)
              return (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className="relative px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150"
                >
                  {({ isActive: routerActive }) => {
                    const active = link.to === '/' ? location.pathname === '/' : routerActive
                    return (
                      <>
                        <span className={cn(active ? 'text-brand-600' : 'text-slate-500 hover:text-slate-800')}>
                          {link.label}
                        </span>
                        {active && (
                          <motion.div
                            layoutId="nav-indicator"
                            className="absolute bottom-0 left-2 right-2 h-0.5 bg-brand-500 rounded-full"
                            transition={{ type: 'spring', damping: 30, stiffness: 400 }}
                          />
                        )}
                      </>
                    )
                  }}
                </NavLink>
              )
            })}
          </div>

          {/* Availability + right side */}
          <div className="hidden md:flex items-center">
            <AvailabilityPill data={data} loading={loading} />
          </div>
        </div>
      </div>
    </nav>
  )
}
