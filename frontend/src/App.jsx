import { NavLink, Route, Routes } from 'react-router-dom'
import Footer from './components/Footer'
import Notice from './components/Notice'
import Demo from './pages/Demo'
import FindTicket from './pages/FindTicket'
import Home from './pages/Home'
import MyBookings from './pages/MyBookings'
import NotFound from './pages/NotFound'
import { useRail } from './rail'

export default function App() {
  const { tickets } = useRail()
  const active = tickets.filter((t) => t.status !== 'CANCELLED').length

  return (
    <>
      <header className="top">
        <NavLink to="/" className="brand">RailReserve</NavLink>
        <nav>
          <NavLink to="/" end>Book</NavLink>
          <NavLink to="/ticket">Find a ticket</NavLink>
          <NavLink to="/bookings">My bookings{active > 0 && <span className="badge">{active}</span>}</NavLink>
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/ticket/:pnr?" element={<FindTicket />} />
          <Route path="/bookings" element={<MyBookings />} />
          <Route path="/demo" element={<Demo />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <Notice />
    </>
  )
}
