// Navbar component
// Top navigation bar for the Railway Reservation System
// Features:
//   - App title on the left
//   - Navigation links in the center
//   - Live availability counter on the right

import { NavLink } from 'react-router-dom';
import { useAvailability } from '../../hooks/useAvailability';
import LoadingSpinner from '../ui/LoadingSpinner';

export default function Navbar() {
  // Custom hook that polls /api/status/summary every 10 seconds
  // Returns: { data, loading, error, refetch }
  const { data, loading, error } = useAvailability();

  return (
    // Navbar container: sticky at top, full width, flexbox for horizontal layout
    // sticky: stays at top when scrolling
    // top-0: sticks to the very top
    // z-50: appears above other content
    // bg-white: white background
    // shadow-md: subtle shadow to separate from content
    // px-6: horizontal padding
    // py-4: vertical padding
    <nav className="sticky top-0 z-50 bg-white shadow-md px-6 py-4">
      {/* Main navbar content: flex container for left, center, and right sections */}
      {/* justify-between: spreads items to edges (left/center/right) */}
      {/* items-center: vertically centers all items */}
      <div className="flex justify-between items-center max-w-7xl mx-auto">
        {/* LEFT SECTION: App title and branding */}
        <div className="flex-shrink-0">
          {/* Title with emoji */}
          {/* text-2xl: large text size */}
          {/* font-bold: bold weight */}
          {/* text-blue-600: blue colour */}
          <h1 className="text-2xl font-bold text-blue-600">
            🚂 Railway Reservation
          </h1>
        </div>

        {/* CENTER SECTION: Navigation links */}
        {/* flex: horizontal layout */}
        {/* gap-8: spacing between links */}
        <div className="flex gap-8">
          {/* NavLink: React Router component for client-side navigation */}
          {/* Unlike <a> tags which reload the page, NavLink updates the view instantly */}
          {/* to="/": the route this link goes to */}
          {/* className: function receives { isActive } to conditionally style the link */}
          {/* isActive = true when the current URL matches this link's route */}

          {/* Link 1: Book Ticket */}
          <NavLink
            to="/"
            className={({ isActive }) =>
              `text-sm font-medium transition ${
                isActive
                  ? 'text-blue-600 underline'
                  : 'text-gray-600 hover:text-gray-900'
              }`
            }
          >
            📝 Book Ticket
          </NavLink>

          {/* Link 2: PNR Status */}
          <NavLink
            to="/status"
            className={({ isActive }) =>
              `text-sm font-medium transition ${
                isActive
                  ? 'text-blue-600 underline'
                  : 'text-gray-600 hover:text-gray-900'
              }`
            }
          >
            🔍 PNR Status
          </NavLink>

          {/* Link 3: Train Chart */}
          <NavLink
            to="/chart"
            className={({ isActive }) =>
              `text-sm font-medium transition ${
                isActive
                  ? 'text-blue-600 underline'
                  : 'text-gray-600 hover:text-gray-900'
              }`
            }
          >
            📊 Train Chart
          </NavLink>

          {/* Link 4: Booking History */}
          <NavLink
            to="/history"
            className={({ isActive }) =>
              `text-sm font-medium transition ${
                isActive
                  ? 'text-blue-600 underline'
                  : 'text-gray-600 hover:text-gray-900'
              }`
            }
          >
            📜 History
          </NavLink>
        </div>

        {/* RIGHT SECTION: Live availability counter */}
        {/* bg-gray-50: light gray background to make it stand out */}
        {/* rounded-lg: rounded corners */}
        {/* p-3: padding */}
        {/* text-sm: small text size */}
        <div className="bg-gray-50 rounded-lg p-3 text-sm">
          {/* Show loading spinner if data is still being fetched */}
          {loading && (
            <LoadingSpinner size="sm" message="Loading..." />
          )}

          {/* Show error message if API call failed */}
          {error && (
            <span className="text-red-600 font-medium">🔴 Engine offline</span>
          )}

          {/* Show availability data if successfully loaded */}
          {!loading && !error && (
            <div className="flex gap-4 whitespace-nowrap">
              {/* Available berths counter */}
              {/* Shows how many confirmed berths are available (out of 40 total) */}
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <span className="font-medium">
                  {data.availableBerths} available
                </span>
              </span>

              {/* RAC occupied counter */}
              {/* Shows how many RAC seats are occupied (out of 18 total) */}
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 bg-yellow-500 rounded-full" />
                <span>RAC: {data.racOccupied}/{data.racTotal}</span>
              </span>

              {/* Waitlist occupied counter */}
              {/* Shows how many waitlist positions are occupied (out of 10 total) */}
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 bg-red-500 rounded-full" />
                <span>WL: {data.wlOccupied}/{data.wlTotal}</span>
              </span>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
