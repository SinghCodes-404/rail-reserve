import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { RefreshCw, Users, BedDouble, Clock } from 'lucide-react'
import { getChart } from '../api/status'
import { useToast } from '../context/ToastContext'
import PageHeader from '../components/layout/PageHeader'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import StatusBadge from '../components/ui/StatusBadge'
import { SkeletonBerthGrid } from '../components/ui/Skeleton'
import CoachVisualization from '../components/chart/CoachVisualization'
import ChartLegend from '../components/chart/ChartLegend'
import { staggerContainer, staggerItem } from '../lib/animations'

function formatTime(isoStr) {
  if (!isoStr) return ''
  return new Date(isoStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

export default function TrainChart() {
  const navigate = useNavigate()
  const { addToast } = useToast()

  const [chartData, setChartData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const fetchChart = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    try {
      const data = await getChart()
      setChartData(data)
    } catch (err) {
      addToast('Failed to load train chart. ' + err.message, 'error')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [addToast])

  useEffect(() => { fetchChart() }, [fetchChart])

  const stats = chartData?.stats ?? {}
  const confirmedBerths = chartData?.confirmed ?? []
  const racPassengers = chartData?.rac ?? []
  const wlPassengers = chartData?.waitlist ?? []

  const availableBerths = (stats.confirmedTotal ?? 32) - (stats.confirmedOccupied ?? 0)

  return (
    <div>
      <PageHeader
        title="Train Chart"
        subtitle="Visual view of all berth assignments"
        action={
          <Button variant="ghost" size="sm" onClick={() => fetchChart(true)} loading={refreshing} className="gap-1.5">
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            Refresh
          </Button>
        }
      />

      {chartData?.generatedAt && (
        <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-4">
          <Clock size={12} />
          Generated at {formatTime(chartData.generatedAt)}
        </div>
      )}

      {/* Stat pills */}
      {!loading && chartData && (
        <div className="flex flex-wrap gap-2 mb-5">
          <StatPill dot="bg-emerald-500" label="Confirmed" value={`${stats.confirmedOccupied ?? 0}/${stats.confirmedTotal ?? 32}`} />
          <StatPill dot="bg-amber-500"  label="RAC"       value={`${stats.racOccupied ?? 0}/${stats.racTotal ?? 18}`} />
          <StatPill dot="bg-rose-500"   label="Waitlist"  value={`${stats.wlOccupied ?? 0}/${stats.wlTotal ?? 10}`} />
          <StatPill dot="bg-slate-300"  label="Available" value={`${availableBerths}`} />
        </div>
      )}

      {loading ? (
        <SkeletonBerthGrid />
      ) : (
        <>
          {/* Legend */}
          <div className="flex items-center justify-between mb-4">
            <ChartLegend />
          </div>

          {/* Coach visualization */}
          <div className="mb-6">
            <CoachVisualization confirmedBerths={confirmedBerths} />
          </div>

          {/* RAC Section */}
          <Section
            title="RAC — Reservation Against Cancellation"
            count={racPassengers.length}
            total={stats.racTotal ?? 18}
            color="amber"
            empty={
              <EmptyState icon={Users} title="No RAC passengers" description="RAC slots are currently empty." className="py-8" />
            }
          >
            <motion.div
              variants={staggerContainer}
              initial="initial"
              animate="animate"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
            >
              {racPassengers.map((p) => (
                <motion.div key={p.pnr} variants={staggerItem}>
                  <PassengerCard
                    pnr={p.pnr}
                    name={p.name}
                    age={p.age}
                    gender={p.gender}
                    slotLabel={`RAC Slot #${(p.racSlot ?? 0) + 1}`}
                    status="RAC"
                    onClick={() => navigate(`/status?pnr=${p.pnr}`)}
                  />
                </motion.div>
              ))}
            </motion.div>
          </Section>

          {/* Waitlist Section */}
          <Section
            title="Waitlist"
            count={wlPassengers.length}
            total={stats.wlTotal ?? 10}
            color="rose"
            empty={
              <EmptyState icon={Users} title="No waitlisted passengers" description="Waitlist is empty." className="py-8" />
            }
          >
            <motion.div
              variants={staggerContainer}
              initial="initial"
              animate="animate"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
            >
              {wlPassengers.map((p) => (
                <motion.div key={p.pnr} variants={staggerItem}>
                  <PassengerCard
                    pnr={p.pnr}
                    name={p.name}
                    age={p.age}
                    gender={p.gender}
                    slotLabel={`WL Position #${p.wlPosition}`}
                    status="WAITLIST"
                    onClick={() => navigate(`/status?pnr=${p.pnr}`)}
                  />
                </motion.div>
              ))}
            </motion.div>
          </Section>
        </>
      )}
    </div>
  )
}

function StatPill({ dot, label, value }) {
  return (
    <div className="flex items-center gap-1.5 bg-white rounded-full border border-surface-200 px-3 py-1.5 shadow-soft">
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      <span className="text-xs text-slate-600">{label}</span>
      <span className="text-xs font-bold font-mono text-slate-800">{value}</span>
    </div>
  )
}

function Section({ title, count, total, color, children, empty }) {
  const colorMap = { amber: 'bg-amber-50 text-amber-700', rose: 'bg-rose-50 text-rose-700' }
  return (
    <div className="mt-6">
      <div className="flex items-center gap-3 mb-3">
        <h2 className="text-base font-semibold text-slate-800">{title}</h2>
        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${colorMap[color]}`}>
          {count}/{total}
        </span>
      </div>
      {count === 0 ? empty : children}
    </div>
  )
}

function PassengerCard({ pnr, name, age, gender, slotLabel, status, onClick }) {
  return (
    <div
      onClick={onClick}
      className="bg-white rounded-xl border border-surface-200/60 shadow-soft hover:shadow-medium transition-shadow duration-150 p-4 cursor-pointer group"
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <StatusBadge status={status} />
        <span className="text-xs text-slate-400">{slotLabel}</span>
      </div>
      <p className="font-semibold text-slate-900 text-sm truncate group-hover:text-brand-600 transition-colors">{name}</p>
      <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
        <span>Age {age}</span>
        <span>·</span>
        <span>{gender === 'M' ? 'Male' : 'Female'}</span>
      </div>
      <p className="font-mono text-xs text-slate-300 mt-2">{pnr}</p>
    </div>
  )
}
