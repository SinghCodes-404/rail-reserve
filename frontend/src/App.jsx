import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ToastProvider } from './context/ToastContext'
import AppShell from './components/layout/AppShell'
import Dashboard from './pages/Dashboard'
import BookTicket from './pages/BookTicket'
import PNRStatus from './pages/PNRStatus'
import TrainChart from './pages/TrainChart'
import BookingHistory from './pages/BookingHistory'

const pageVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.22, ease: 'easeOut' } },
  exit:    { opacity: 0, y: -6, transition: { duration: 0.15 } },
}

function AnimatedRoutes() {
  const location = useLocation()
  return (
    <AnimatePresence mode="wait">
      <motion.div key={location.pathname} {...pageVariants}>
        <Routes location={location}>
          <Route path="/"        element={<Dashboard />} />
          <Route path="/book"    element={<BookTicket />} />
          <Route path="/status"  element={<PNRStatus />} />
          <Route path="/chart"   element={<TrainChart />} />
          <Route path="/history" element={<BookingHistory />} />
        </Routes>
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
