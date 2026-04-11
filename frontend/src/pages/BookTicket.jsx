import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, Copy, ArrowRight, Train, Users, BedDouble, AlertCircle, CheckCircle } from 'lucide-react'
import { bookTicket } from '../api/booking'
import { useBookingHistory } from '../hooks/useBookingHistory'
import { useAvailability } from '../hooks/useAvailability'
import { useToast } from '../context/ToastContext'
import PageHeader from '../components/layout/PageHeader'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import RadioCardGroup from '../components/ui/RadioCardGroup'
import Card from '../components/ui/Card'
import StatusBadge from '../components/ui/StatusBadge'
import Modal from '../components/ui/Modal'
import ProgressRing from '../components/ui/ProgressRing'
import { CAPACITY } from '../lib/constants'
import { fadeInUp } from '../lib/animations'

const GENDER_OPTIONS = [
  { value: 'M', label: 'Male',   icon: '♂', description: 'Male passenger' },
  { value: 'F', label: 'Female', icon: '♀', description: 'Female passenger' },
]

function getBerthOptions(age, gender) {
  const isPriority = age >= 60 || gender === 'F'
  return [
    { value: 'LOWER',  label: 'Lower Berth',  icon: '🛏', description: 'Easy access, ground level', badge: isPriority ? 'Recommended' : null },
    { value: 'MIDDLE', label: 'Middle Berth', icon: '🪜', description: 'Standard berth, good privacy' },
    { value: 'UPPER',  label: 'Upper Berth',  icon: '⬆', description: 'Highest berth, most privacy' },
  ]
}

function validate(form) {
  const errors = {}
  if (!form.name.trim() || form.name.trim().length < 2) errors.name = 'Name must be at least 2 characters'
  if (form.name.trim().length > 50) errors.name = 'Name must not exceed 50 characters'
  const age = parseInt(form.age, 10)
  if (!form.age || isNaN(age) || age < 1 || age > 120) errors.age = 'Enter a valid age (1–120)'
  if (!form.gender) errors.gender = 'Select a gender'
  if (!form.preference) errors.preference = 'Select a berth preference'
  return errors
}

export default function BookTicket() {
  const navigate = useNavigate()
  const { addBooking } = useBookingHistory()
  const { data: avail, loading: availLoading, refetch } = useAvailability()
  const { addToast } = useToast()

  const [form, setForm] = useState({ name: '', age: '', gender: '', preference: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [copied, setCopied] = useState(false)

  const age = parseInt(form.age, 10) || 0

  const set = (field) => (val) => {
    setForm((f) => ({ ...f, [field]: typeof val === 'string' ? val : val.target.value }))
    setErrors((e) => { const n = {...e}; delete n[field]; return n })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate(form)
    if (Object.keys(errs).length) { setErrors(errs); return }

    setLoading(true)
    try {
      const data = await bookTicket({
        name: form.name.trim(),
        age: parseInt(form.age, 10),
        gender: form.gender,
        preference: form.preference,
      })
      setResult(data)
      addBooking(data)
      refetch()
    } catch (err) {
      addToast(err.message || 'Booking failed. Please try again.', 'error', { title: 'Booking Failed' })
    } finally {
      setLoading(false)
    }
  }

  const copyPNR = () => {
    navigator.clipboard.writeText(result.pnr).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const reset = () => {
    setResult(null)
    setForm({ name: '', age: '', gender: '', preference: '' })
    setErrors({})
  }

  const berthOptions = getBerthOptions(age, form.gender)

  return (
    <div>
      <PageHeader title="Book a Ticket" subtitle="Fill in passenger details to reserve your berth" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form */}
        <div className="lg:col-span-2">
          <Card>
            <form onSubmit={handleSubmit} className="space-y-6">
              <Input
                label="Passenger Name"
                required
                placeholder="Full name as on ID"
                value={form.name}
                onChange={set('name')}
                error={errors.name}
              />

              <div>
                <Input
                  label="Age"
                  required
                  type="number"
                  min="1" max="120"
                  placeholder="Enter age"
                  value={form.age}
                  onChange={set('age')}
                  error={errors.age}
                />
                <AnimatePresence>
                  {age >= 60 && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-2 flex items-center gap-2 text-amber-600 text-xs overflow-hidden"
                    >
                      <AlertCircle size={13} />
                      Senior citizen — lower berth priority applies automatically
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <RadioCardGroup
                label="Gender *"
                options={GENDER_OPTIONS}
                value={form.gender}
                onChange={set('gender')}
                columns={2}
                error={errors.gender}
              />

              <RadioCardGroup
                label="Berth Preference *"
                options={berthOptions}
                value={form.preference}
                onChange={set('preference')}
                columns={3}
                error={errors.preference}
              />

              <Button type="submit" size="lg" loading={loading} className="w-full">
                {loading ? 'Processing...' : 'Confirm Booking'}
              </Button>
            </form>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          {/* How it works */}
          <Card>
            <p className="text-sm font-semibold text-slate-700 mb-4">How it works</p>
            <div className="space-y-3">
              {[
                { n: 1, text: 'Fill in passenger details' },
                { n: 2, text: 'System finds best available berth' },
                { n: 3, text: 'Get your 6-digit PNR instantly' },
                { n: 4, text: 'Use PNR to check or cancel' },
              ].map(({ n, text }) => (
                <div key={n} className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-brand-100 text-brand-600 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">{n}</span>
                  <span className="text-sm text-slate-600">{text}</span>
                </div>
              ))}
            </div>
          </Card>

          {/* Live availability */}
          <Card>
            <p className="text-sm font-semibold text-slate-700 mb-3">Current Availability</p>
            {availLoading ? (
              <p className="text-xs text-slate-400">Loading...</p>
            ) : avail ? (
              <div className="space-y-2.5">
                <AvailRow color="bg-emerald-500" label="Confirmed" val={avail.availableBerths} total={CAPACITY.confirmed} />
                <AvailRow color="bg-amber-500" label="RAC" val={CAPACITY.rac - (avail.racOccupied ?? 0)} total={CAPACITY.rac} />
                <AvailRow color="bg-rose-500" label="Waitlist" val={CAPACITY.waitlist - (avail.wlOccupied ?? 0)} total={CAPACITY.waitlist} />
              </div>
            ) : null}
          </Card>

          {/* Status guide */}
          <Card>
            <p className="text-sm font-semibold text-slate-700 mb-3">Status Guide</p>
            <div className="space-y-2">
              <StatusRow badge="CONFIRMED" desc="Berth assigned" />
              <StatusRow badge="RAC" desc="Shared berth, awaiting confirm" />
              <StatusRow badge="WAITLIST" desc="In queue, no berth yet" />
            </div>
          </Card>
        </div>
      </div>

      {/* Success Modal */}
      <Modal open={!!result} onClose={reset} className="max-w-lg">
        {result && <BookingSuccessContent result={result} onViewTicket={() => navigate(`/status?pnr=${result.pnr}`)} onReset={reset} onCopy={copyPNR} copied={copied} />}
      </Modal>
    </div>
  )
}

function AvailRow({ color, label, val, total }) {
  const pct = Math.max(0, Math.min(100, (val / total) * 100))
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <div className="flex items-center gap-1.5"><span className={`w-1.5 h-1.5 rounded-full ${color}`} /><span className="text-slate-600">{label}</span></div>
        <span className="font-mono font-semibold text-slate-700">{val}/{total}</span>
      </div>
      <div className="h-1.5 rounded-full bg-surface-100 overflow-hidden">
        <div className={`h-full rounded-full ${color} transition-all duration-700`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function StatusRow({ badge, desc }) {
  return (
    <div className="flex items-center justify-between">
      <StatusBadge status={badge} />
      <span className="text-xs text-slate-500">{desc}</span>
    </div>
  )
}

function BookingSuccessContent({ result, onViewTicket, onReset, onCopy, copied }) {
  const isConfirmed = result.status === 'CONFIRMED'
  const isRAC = result.status === 'RAC'

  return (
    <motion.div {...fadeInUp} className="text-center">
      {/* Animated check */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', damping: 15, stiffness: 300, delay: 0.1 }}
        className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4"
      >
        <CheckCircle size={32} className="text-emerald-500" />
      </motion.div>

      <h2 className="text-xl font-bold text-slate-900 mb-1">
        {isConfirmed ? 'Booking Confirmed!' : isRAC ? 'Added to RAC' : 'Added to Waitlist'}
      </h2>
      <p className="text-sm text-slate-500 mb-5">
        {isConfirmed ? 'Your berth has been reserved.' : isRAC ? 'You share a berth and will be promoted if available.' : 'You are in the queue. Promotion happens on cancellations.'}
      </p>

      {/* PNR */}
      <div className="flex items-center justify-center gap-3 bg-surface-50 rounded-xl p-4 mb-5">
        <div>
          <p className="text-xs text-slate-500 mb-1">PNR Number</p>
          <p className="font-mono text-2xl font-bold text-slate-900 tracking-wider">{result.pnr}</p>
        </div>
        <button onClick={onCopy} className="p-2 rounded-lg hover:bg-surface-200 text-slate-400 hover:text-slate-700 transition-colors">
          {copied ? <Check size={16} className="text-emerald-500" /> : <Copy size={16} />}
        </button>
      </div>

      {/* Status badge + berth info */}
      <div className="flex flex-col items-center gap-2 mb-5">
        <StatusBadge status={result.status} />
        {result.status === 'CONFIRMED' && (
          <p className="text-sm text-slate-600">Berth #{result.berthNumber} — {result.berthType?.toLowerCase()}</p>
        )}
        {result.status === 'RAC' && <p className="text-sm text-slate-600">RAC Slot #{result.racSlot + 1}</p>}
        {result.status === 'WAITLIST' && <p className="text-sm text-slate-600">Waitlist Position #{result.wlPosition}</p>}
      </div>

      {/* Detail grid */}
      <div className="grid grid-cols-2 gap-3 text-sm mb-6">
        <Detail label="Name" value={result.name} />
        <Detail label="Age" value={result.age} />
        <Detail label="Gender" value={result.gender === 'M' ? 'Male' : 'Female'} />
        <Detail label="Status" value={result.status} />
      </div>

      <div className="flex gap-3">
        <Button variant="secondary" className="flex-1" onClick={onReset}>Book Another</Button>
        <Button className="flex-1 gap-2" onClick={onViewTicket}>View Ticket <ArrowRight size={15} /></Button>
      </div>
    </motion.div>
  )
}

function Detail({ label, value }) {
  return (
    <div className="bg-surface-50 rounded-xl p-3 text-left">
      <p className="text-xs text-slate-400 mb-0.5">{label}</p>
      <p className="font-semibold text-slate-800 text-sm">{value}</p>
    </div>
  )
}
