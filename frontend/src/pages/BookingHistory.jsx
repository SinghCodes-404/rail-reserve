import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { History, Trash2, ExternalLink, RefreshCw, ArrowUpCircle } from 'lucide-react'
import { getPNRStatus } from '../api/status'
import { useBookingHistory } from '../hooks/useBookingHistory'
import { useToast } from '../context/ToastContext'
import PageHeader from '../components/layout/PageHeader'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import StatusBadge from '../components/ui/StatusBadge'
import EmptyState from '../components/ui/EmptyState'
import Modal from '../components/ui/Modal'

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

function berthShortInfo(b) {
  if (b.status === 'CONFIRMED' && b.berthNumber) return `Berth #${b.berthNumber}`
  if (b.status === 'RAC' && b.racPosition != null) return `RAC ${b.racPosition}`
  if (b.status === 'WAITLIST' && b.wlPosition != null) return `WL #${b.wlPosition}`
  return b.status
}

export default function BookingHistory() {
  const navigate = useNavigate()
  const { history, removeBooking, clearHistory } = useBookingHistory()
  const { addToast } = useToast()

  const [liveStatuses, setLiveStatuses] = useState({})
  const [syncing, setSyncing] = useState(false)
  const [showClear, setShowClear] = useState(false)

  // Fetch live status for all PNRs on mount
  useEffect(() => {
    if (history.length === 0) return
    setSyncing(true)
    const results = {}
    Promise.allSettled(
      history.map((b) => getPNRStatus(b.pnr).then((data) => { results[b.pnr] = data.passenger }))
    ).finally(() => {
      setLiveStatuses(results)
      setSyncing(false)
    })
  }, [])

  const handleClear = () => {
    clearHistory()
    setShowClear(false)
    addToast('Booking history cleared', 'info')
  }

  const handleRemove = (pnr) => {
    removeBooking(pnr)
    addToast('Booking removed from history', 'info')
  }

  return (
    <div>
      <PageHeader
        title="Booking History"
        subtitle="Tickets booked from this browser session"
        action={
          history.length > 0 && (
            <div className="flex items-center gap-2">
              {syncing && (
                <span className="flex items-center gap-1.5 text-xs text-slate-400">
                  <RefreshCw size={12} className="animate-spin" /> Syncing...
                </span>
              )}
              <Button variant="ghost-danger" size="sm" onClick={() => setShowClear(true)}>
                <Trash2 size={14} />
                Clear All
              </Button>
            </div>
          )
        }
      />

      {/* Info banner */}
      <div className="bg-brand-50 border border-brand-100 rounded-xl px-4 py-3 mb-6 text-xs text-brand-700 flex items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0" />
        History is stored in your browser only and is not synced across devices.
      </div>

      {history.length === 0 ? (
        <EmptyState
          icon={History}
          title="No bookings yet"
          description="Tickets you book will appear here so you can track and manage them."
          action={<Button onClick={() => navigate('/book')}>Book a Ticket</Button>}
        />
      ) : (
        <motion.div
          initial="initial"
          animate="animate"
          className="grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          <AnimatePresence>
            {history.map((booking) => {
              const live = liveStatuses[booking.pnr]
              const effectiveStatus = live?.status ?? booking.status
              const wasPromoted = live && live.status !== booking.status && live.status === 'CONFIRMED'

              return (
                <motion.div
                  key={booking.pnr}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -30, transition: { duration: 0.2 } }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                  layout
                >
                  <Card className="flex flex-col gap-3 h-full">
                    {/* Top row */}
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-mono text-xl font-bold text-slate-900 tracking-wider">{booking.pnr}</p>
                        <p className="text-xs text-slate-400 mt-0.5">{formatRelativeTime(booking.bookedAt)}</p>
                      </div>
                      <StatusBadge status={effectiveStatus} />
                    </div>

                    {/* Passenger info */}
                    <div>
                      <p className="font-semibold text-slate-800 text-base">{booking.name}</p>
                      <div className="flex gap-3 mt-1 text-xs text-slate-500">
                        <span>Age {booking.age}</span>
                        <span>·</span>
                        <span>{booking.gender === 'M' ? 'Male' : 'Female'}</span>
                        <span>·</span>
                        <span>{live ? berthShortInfo(live) : berthShortInfo(booking)}</span>
                      </div>
                    </div>

                    {/* Promotion badge */}
                    <AnimatePresence>
                      {wasPromoted && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          className="flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 rounded-lg px-3 py-2"
                        >
                          <ArrowUpCircle size={13} className="text-emerald-500" />
                          Promoted to Confirmed!
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Actions */}
                    <div className="flex gap-2 mt-auto">
                      <Button
                        variant="secondary"
                        size="sm"
                        className="flex-1 gap-1.5"
                        onClick={() => navigate(`/status?pnr=${booking.pnr}`)}
                      >
                        <ExternalLink size={13} />
                        View Status
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-rose-400 hover:text-rose-600 hover:bg-rose-50"
                        onClick={() => handleRemove(booking.pnr)}
                      >
                        <Trash2 size={15} />
                      </Button>
                    </div>
                  </Card>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Clear confirmation */}
      <Modal open={showClear} onClose={() => setShowClear(false)} title="Clear All History?">
        <p className="text-sm text-slate-600 mb-6">
          This will remove all {history.length} booking records from your browser. Your actual bookings in the system are NOT affected.
        </p>
        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={() => setShowClear(false)}>Cancel</Button>
          <Button variant="danger" className="flex-1" onClick={handleClear}>Clear All</Button>
        </div>
      </Modal>
    </div>
  )
}
