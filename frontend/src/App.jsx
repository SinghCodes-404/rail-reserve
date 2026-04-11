import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ToastProvider } from './context/ToastContext'
import AppShell from './components/layout/AppShell'

// Page-level code splitting — each page loads its own chunk on first visit
const Dashboard     = lazy(() => import('./pages/Dashboard'))
const BookTicket    = lazy(() => import('./pages/BookTicket'))
const PNRStatus     = lazy(() => import('./pages/PNRStatus'))
const TrainChart    = lazy(() => import('./pages/TrainChart'))
const BookingHistory = lazy(() => import('./pages/BookingHistory'))
const NotFound      = lazy(() => import('./pages/NotFound'))

const pageVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.22, ease: 'easeOut' } },
  exit:    { opacity: 0, y: -6, transition: { duration: 0.15 } },
}

// Minimal fallback shown during chunk load — matches app background
function PageFallback() {
  return (
    <div className="min-h-[40vh] flex items-center justify-center">
      <div className="w-6 h-6 rounded-full border-2 border-brand-200 border-t-brand-500 animate-spin" />
    </div>
  )
}

function AnimatedRoutes() {
  const location = useLocation()
  return (
    <AnimatePresence mode="wait">
      <motion.div key={location.pathname} {...pageVariants}>
        <Suspense fallback={<PageFallback />}>
          <Routes location={location}>
            <Route path="/"        element={<Dashboard />} />
            <Route path="/book"    element={<BookTicket />} />
            <Route path="/status"  element={<PNRStatus />} />
            <Route path="/chart"   element={<TrainChart />} />
            <Route path="/history" element={<BookingHistory />} />
            <Route path="*"        element={<NotFound />} />
          </Routes>
        </Suspense>
      </motion.div>
    </AnimatePresence>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AppShell>
          <AnimatedRoutes />
        </AppShell>
      </ToastProvider>
    </BrowserRouter>
  )
}
