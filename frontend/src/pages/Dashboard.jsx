import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Ticket, Search, LayoutList, ArrowRight, Clock } from 'lucide-react'
import { useAvailability } from '../hooks/useAvailability'
import { useBookingHistory } from '../hooks/useBookingHistory'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import ProgressRing from '../components/ui/ProgressRing'
import StatusBadge from '../components/ui/StatusBadge'
import { SkeletonStatCard } from '../components/ui/Skeleton'
import { CAPACITY } from '../lib/constants'
import { staggerContainer, staggerItem } from '../lib/animations'

function formatRelativeTime(isoStr) {
  if (!isoStr) return ''
  const diff = Date.now() - new Date(isoStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

export default function Dashboard() {
  const navigate = useNavigate()
  const { data, loading } = useAvailability()
  const { history } = useBookingHistory()

  const available = data?.availableBerths ?? 0
  const confirmedOccupied = CAPACITY.confirmed - available
  const confirmedPct = Math.round((confirmedOccupied / CAPACITY.confirmed) * 100)
  const racPct = Math.round(((data?.racOccupied ?? 0) / CAPACITY.rac) * 100)
  const wlPct = Math.round(((data?.wlOccupied ?? 0) / CAPACITY.waitlist) * 100)

  const recentHistory = history.slice(0, 3)

  return (
    <div>
      {/* Hero */}
      <div className="rounded-3xl bg-gradient-to-br from-brand-50 via-white to-emerald-50/40 border border-surface-200/60 px-8 py-10 mb-8">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
          <p className="text-sm font-semibold text-brand-500 tracking-wide uppercase mb-1">Railway Reservation</p>
          <h1 className="text-4xl font-bold text-slate-900 tracking-tight mb-1">Rajdhani Express</h1>
          <p className="text-slate-500 text-base">New Delhi → Mumbai Central &nbsp;·&nbsp; Train 12951</p>
        </motion.div>
      </div>

      {/* Stat Cards */}
      <motion.div
        variants={staggerContainer}
        initial="initial"
        animate="animate"
        className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8"
      >
        {loading ? (
          [0,1,2].map(i => <SkeletonStatCard key={i} />)
        ) : (
          <>
            <StatCard
              label="Available Berths"
              value={available}
              fraction={`${available}/${CAPACITY.confirmed}`}
              pct={100 - confirmedPct}
              ringColor="#10b981"
              trackColor="#d1fae5"
              valueColor="text-emerald-600"
            />
            <StatCard
              label="RAC Occupied"
              value={data?.racOccupied ?? 0}
              fraction={`${data?.racOccupied ?? 0}/${CAPACITY.rac}`}
              pct={racPct}
              ringColor="#f59e0b"
              trackColor="#fef3c7"
              valueColor="text-amber-600"
            />
            <StatCard
              label="Waitlist"
              value={data?.wlOccupied ?? 0}
              fraction={`${data?.wlOccupied ?? 0}/${CAPACITY.waitlist}`}
              pct={wlPct}
              ringColor="#f43f5e"
              trackColor="#ffe4e6"
              valueColor="text-rose-600"
            />
          </>
        )}
      </motion.div>

      {/* Quick actions */}
      <motion.div
        variants={staggerContainer}
        initial="initial"
        animate="animate"
        className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8"
      >
        <QuickAction
          icon={<Ticket size={28} className="text-brand-500" />}
          title="Book a Ticket"
          description="Reserve your seat on the next train"
          onClick={() => navigate('/book')}
        />
        <QuickAction
          icon={<Search size={28} className="text-emerald-500" />}
          title="Check PNR"
          description="Track your booking status instantly"
          onClick={() => navigate('/status')}
        />
        <QuickAction
          icon={<LayoutList size={28} className="text-violet-500" />}
          title="Train Chart"
          description="View all seat assignments visually"
          onClick={() => navigate('/chart')}
        />
      </motion.div>

      {/* Recent Bookings */}
      {recentHistory.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-slate-700">Recent Bookings</h2>
            <button
              onClick={() => navigate('/history')}
              className="text-sm text-brand-600 hover:underline flex items-center gap-1"
            >
              View all <ArrowRight size={14} />
            </button>
          </div>
          <div className="space-y-2">
            {recentHistory.map((b) => (
              <div
                key={b.pnr}
                onClick={() => navigate(`/status?pnr=${b.pnr}`)}
                className="flex items-center justify-between bg-white rounded-xl border border-surface-200/60 px-4 py-3 hover:shadow-medium transition-shadow duration-150 cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm font-bold text-slate-800">{b.pnr}</span>
                  <span className="text-sm text-slate-600">{b.name}</span>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={b.status} />
                  <span className="text-xs text-slate-400 flex items-center gap-1">
                    <Clock size={11} />
                    {formatRelativeTime(b.bookedAt)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  )
}

function StatCard({ label, value, fraction, pct, ringColor, trackColor, valueColor }) {
  return (
    <motion.div variants={staggerItem}>
      <Card className="flex items-center gap-5">
        <ProgressRing value={pct} size={68} strokeWidth={7} color={ringColor} trackColor={trackColor} label={`${pct}%`} />
        <div>
          <p className={`text-3xl font-bold tabular-nums ${valueColor}`}>{value}</p>
          <p className="text-sm font-medium text-slate-600 mt-0.5">{label}</p>
          <p className="text-xs text-slate-400 font-mono mt-0.5">{fraction}</p>
        </div>
      </Card>
    </motion.div>
  )
}

function QuickAction({ icon, title, description, onClick }) {
  return (
    <motion.div variants={staggerItem}>
      <Card
        hoverable
        onClick={onClick}
        className="group flex flex-col gap-3"
      >
        <div className="w-12 h-12 bg-surface-50 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform duration-200">
          {icon}
        </div>
        <div>
          <p className="font-semibold text-slate-900">{title}</p>
          <p className="text-sm text-slate-500 mt-0.5">{description}</p>
        </div>
        <ArrowRight size={16} className="text-slate-300 group-hover:text-brand-400 group-hover:translate-x-1 transition-all duration-200 mt-auto" />
      </Card>
    </motion.div>
  )
}
