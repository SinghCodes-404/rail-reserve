import { useState, useEffect } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Ticket, XCircle, CheckCircle, ArrowUpCircle } from 'lucide-react'
import { getPNRStatus } from '../api/status'
import { cancelTicket } from '../api/booking'
import { useBookingHistory } from '../hooks/useBookingHistory'
import { useToast } from '../context/ToastContext'
import PageHeader from '../components/layout/PageHeader'
import Button from '../components/ui/Button'
import StatusBadge from '../components/ui/StatusBadge'
import Modal from '../components/ui/Modal'
import EmptyState from '../components/ui/EmptyState'
import { SkeletonTicketCard } from '../components/ui/Skeleton'
import { STATUS_STYLES } from '../lib/constants'
import { fadeInUp } from '../lib/animations'

export default function PNRStatus() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { removeBooking } = useBookingHistory()
  const { addToast } = useToast()

  const [pnrInput, setPnrInput] = useState(searchParams.get('pnr') || '')
  const [pnrError, setPnrError] = useState('')
  const [loading, setLoading] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [passenger, setPassenger] = useState(null)
  const [queriedPNR, setQueriedPNR] = useState('')
  const [notFound, setNotFound] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [cancelResult, setCancelResult] = useState(null)

  // Auto-search if PNR in URL
  useEffect(() => {
    const pnr = searchParams.get('pnr')
    if (pnr && /^\d{6}$/.test(pnr)) {
      setPnrInput(pnr)
      doSearch(pnr)
    }
  }, [])

  async function doSearch(pnr) {
    const val = (pnr ?? pnrInput).trim()
    if (!/^\d{6}$/.test(val)) { setPnrError('Enter a valid 6-digit PNR'); return }
    setPnrError('')
    setLoading(true)
    setPassenger(null)
    setNotFound(false)
    setCancelResult(null)
    try {
      const data = await getPNRStatus(val)
      setPassenger(data.passenger)
      setQueriedPNR(val)
    } catch (err) {
      if (err.status === 404) setNotFound(true)
      else addToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  async function doCancel() {
    setShowConfirm(false)
    setCancelling(true)
    try {
      const data = await cancelTicket(queriedPNR)
      setCancelResult(data)
      removeBooking(queriedPNR)
      setPassenger(null)

      const promotions = data.promotions ?? []
      if (promotions.length > 0) {
        addToast(
          `${promotions.length} passenger${promotions.length > 1 ? 's' : ''} promoted after cancellation`,
          'promotion',
          { title: 'Promotions Triggered' }
        )
      } else {
        addToast('Ticket cancelled successfully', 'success')
      }
    } catch (err) {
      addToast(err.message || 'Cancellation failed', 'error')
    } finally {
      setCancelling(false)
    }
  }

  const resetSearch = () => {
    setPassenger(null)
    setNotFound(false)
    setCancelResult(null)
    setPnrInput('')
    navigate('/status', { replace: true })
  }

  return (
    <div>
      <PageHeader title="Track Your Booking" subtitle="Enter a 6-digit PNR to check ticket status" />

      <div className="max-w-md mx-auto">
        {/* Search bar */}
        <div className="flex gap-2 mb-6">
          <div className="flex-1 relative">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="6-digit PNR"
              value={pnrInput}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, '').slice(0, 6)
                setPnrInput(val)
                setPnrError('')
              }}
              onKeyDown={(e) => e.key === 'Enter' && doSearch()}
              className={`w-full h-13 px-4 font-mono text-lg text-center tracking-widest rounded-xl border outline-none transition-all duration-150
                ${pnrError ? 'border-rose-400 ring-2 ring-rose-400/20' : 'border-surface-200 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20'}
                bg-white placeholder:text-slate-300 placeholder:tracking-normal placeholder:font-sans placeholder:text-base`}
            />
            {/* Progress dots */}
            <div className="flex justify-center gap-1 mt-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <span
                  key={i}
                  className={`w-1.5 h-1.5 rounded-full transition-colors duration-200 ${i < pnrInput.length ? 'bg-brand-500' : 'bg-surface-200'}`}
                />
              ))}
            </div>
          </div>
          <Button onClick={() => doSearch()} loading={loading} size="lg" className="shrink-0 h-13">
            <Search size={18} />
          </Button>
        </div>
        {pnrError && <p className="text-xs text-rose-600 text-center -mt-4 mb-4">{pnrError}</p>}

        {/* States */}
        <AnimatePresence mode="wait">
          {loading && (
            <motion.div key="skeleton" {...fadeInUp}>
              <SkeletonTicketCard />
            </motion.div>
          )}

          {!loading && passenger && (
            <motion.div key="ticket" {...fadeInUp}>
              <TicketCard
                passenger={passenger}
                onCancel={() => setShowConfirm(true)}
                cancelling={cancelling}
                onReset={resetSearch}
              />
            </motion.div>
          )}

          {!loading && notFound && (
            <motion.div key="notfound" {...fadeInUp}>
              <EmptyState
                icon={Ticket}
                title="No ticket found"
                description={`No booking exists for PNR ${queriedPNR}. Double-check the number and try again.`}
                action={<Button variant="secondary" onClick={resetSearch}>Try Again</Button>}
              />
            </motion.div>
          )}

          {!loading && cancelResult && (
            <motion.div key="cancelled" {...fadeInUp}>
              <CancelSuccess result={cancelResult} onReset={resetSearch} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hint */}
        {!loading && !passenger && !notFound && !cancelResult && (
          <p className="text-center text-xs text-slate-400 mt-4">
            Tip: Find your PNR in your booking confirmation
          </p>
        )}
      </div>

      {/* Cancel confirmation modal */}
      <Modal open={showConfirm} onClose={() => setShowConfirm(false)} title="Cancel Booking?">
        <p className="text-sm text-slate-600 mb-1">
          This will cancel PNR <span className="font-mono font-bold text-slate-900">{queriedPNR}</span> for{' '}
          <span className="font-semibold">{passenger?.name}</span>.
        </p>
        <p className="text-sm text-slate-500 mb-6">This action cannot be undone.</p>
        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={() => setShowConfirm(false)}>
            Keep Booking
          </Button>
          <Button variant="danger" className="flex-1" onClick={doCancel}>
            Yes, Cancel
          </Button>
        </div>
      </Modal>
    </div>
  )
}

function TicketCard({ passenger, onCancel, cancelling, onReset }) {
  const style = STATUS_STYLES[passenger.status] || STATUS_STYLES.CONFIRMED

  function berthInfo() {
    if (passenger.status === 'CONFIRMED') return `Berth #${passenger.berthNumber} — ${passenger.berthType?.toLowerCase()}`
    if (passenger.status === 'RAC') return `RAC Slot #${(passenger.racSlot ?? 0) + 1}`
    if (passenger.status === 'WAITLIST') return `Waitlist Position #${passenger.wlPosition}`
    return ''
  }

  return (
    <div className="bg-white rounded-2xl shadow-soft border border-surface-200/60 overflow-hidden">
      {/* Ticket header */}
      <div className={`px-6 py-5 bg-gradient-to-r from-brand-500 to-brand-600`}>
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-brand-200 font-medium mb-1">PNR Number</p>
            <p className="font-mono text-2xl font-bold text-white tracking-wider">{passenger.pnr}</p>
          </div>
          <StatusBadge status={passenger.status} className="mt-1" />
        </div>
      </div>

      {/* Perforation */}
      <div className="border-t-2 border-dashed border-surface-200 mx-4" />

      {/* Body */}
      <div className="px-6 py-5 space-y-4">
        <div>
          <p className="text-xs text-slate-400 mb-0.5">Passenger</p>
          <p className="text-xl font-bold text-slate-900">{passenger.name}</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Detail label="Age" value={passenger.age} />
          <Detail label="Gender" value={passenger.gender === 'M' ? 'Male' : 'Female'} />
          <Detail label="Berth" value={berthInfo() || '—'} className="col-span-2" />
        </div>

        {/* Status info box */}
        <div className={`rounded-xl border p-3 text-xs ${style.bg} ${style.border} ${style.text}`}>
          {passenger.status === 'CONFIRMED' && 'Your berth is confirmed. Board the train at the scheduled time.'}
          {passenger.status === 'RAC' && 'You share a berth. You will be promoted to a full berth if a confirmed passenger cancels.'}
          {passenger.status === 'WAITLIST' && `You are at position #${passenger.wlPosition} on the waitlist. Your chances improve as confirmed/RAC passengers cancel.`}
        </div>

        <div className="flex gap-3 pt-1">
          <Button variant="ghost" className="flex-1" onClick={onReset}>Search Another</Button>
          <Button variant="ghost-danger" className="flex-1" loading={cancelling} onClick={onCancel}>
            <XCircle size={15} />
            Cancel Ticket
          </Button>
        </div>
      </div>
    </div>
  )
}

function CancelSuccess({ result, onReset }) {
  const promotions = result.promotions ?? []
  return (
    <div className="bg-white rounded-2xl shadow-soft border border-surface-200/60 p-6 text-center">
      <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
        <CheckCircle size={28} className="text-emerald-500" />
      </div>
      <h3 className="text-lg font-bold text-slate-900 mb-1">Cancelled!</h3>
      <p className="text-sm text-slate-500 mb-5">PNR {result.pnr} has been cancelled successfully.</p>

      {promotions.length > 0 && (
        <div className="bg-emerald-50 rounded-xl border border-emerald-200 p-4 mb-5 text-left">
          <p className="text-xs font-semibold text-emerald-700 mb-2 flex items-center gap-1.5">
            <ArrowUpCircle size={13} /> Promotions triggered
          </p>
          <div className="space-y-1.5">
            {promotions.map((p, i) => (
              <div key={i} className="flex items-center gap-2 text-xs text-emerald-700">
                <span className="font-mono font-bold">{p.pnr}</span>
                <span className="text-emerald-500">→</span>
                <StatusBadge status={p.toStatus} className="text-[10px] py-0.5 px-2" />
                {p.berthNumber > 0 && <span className="text-emerald-600">Berth #{p.berthNumber}</span>}
                {p.racSlot >= 0 && <span className="text-emerald-600">RAC Slot #{p.racSlot + 1}</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      <Button variant="secondary" className="w-full" onClick={onReset}>Search Another PNR</Button>
    </div>
  )
}

function Detail({ label, value, className }) {
  return (
    <div className={`bg-surface-50 rounded-xl p-3 ${className}`}>
      <p className="text-xs text-slate-400 mb-0.5">{label}</p>
      <p className="font-semibold text-slate-800 text-sm">{value}</p>
    </div>
  )
}
