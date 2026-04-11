// Main App component
// Sets up React Router v6 with 4 routes:
//   / → BookTicket (main booking form)
//   /status → PNRStatus (ticket search & cancellation)
//   /chart → TrainChart (train occupancy visualization)
//   /history → BookingHistory (booking history view)
// All routes wrapped with Layout component (includes Navbar on every page)

import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import BookTicket from './pages/BookTicket';
import PNRStatus from './pages/PNRStatus';
import TrainChart from './pages/TrainChart';
import BookingHistory from './pages/BookingHistory';
import Layout from './components/layout/Layout';

export default function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          {/* / → Main booking form page */}
          <Route path="/" element={<BookTicket />} />
          
          {/* /status → PNR search and ticket details page */}
          {/* Note: If navigated from BookingHistory with state.pnr, it will be pre-filled */}
          <Route path="/status" element={<PNRStatus />} />
          
          {/* /chart → Train occupancy chart and passenger tables */}
          <Route path="/chart" element={<TrainChart />} />
          
          {/* /history → Booking history with live status sync */}
          <Route path="/history" element={<BookingHistory />} />
          
          {/* Catch-all: redirect to home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </Router>
  );
}
