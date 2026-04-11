// PNRStatus.jsx - Check ticket status by PNR
// Single centered card with search bar and ticket details
// Allows users to look up and cancel their tickets

import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Train, CheckCircle2 } from 'lucide-react';
import { getPNRStatus } from '../api/statusApi';
import { cancelTicket } from '../api/bookingApi';
import { useBookingHistory } from '../hooks/useBookingHistory';
import StatusBadge from '../components/ui/StatusBadge';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import ErrorMessage from '../components/ui/ErrorMessage';
import { formatBerthInfo, formatGender } from '../utils/formatters';

export default function PNRStatus() {
  // ===== REACT ROUTER: useLocation() =====
  // useLocation() returns current location object which includes:
  //   - pathname: current URL path (e.g., "/status")
  //   - search: query string (e.g., "?foo=bar")
  //   - state: optional object passed via navigation()
  //
  // How it works for PNR pre-fill:
  // 1. BookingHistory page calls: navigate('/status', { state: { pnr } })
  // 2. This component receives location.state.pnr
  // 3. useEffect() hook runs on mount and pre-fills the input + searches
  // 4. User doesn't need to type the PNR manually
  const location = useLocation();

  // ===== STATE MANAGEMENT =====

  // pnrInput: Controlled input for PNR number (6 digits)
  // Updated on every keystroke, filtered to digits only
  const [pnrInput, setpnrInput] = useState('');

  // loading: Boolean flag. Set to true during API call.
  // Used to disable form and show loading spinner
  const [loading, setLoading] = useState(false);

  // error: String containing error message from API or validation
  // Set when status lookup fails or PNR not found (404)
  const [error, setError] = useState(null);

  // passenger: Object containing ticket details from API response
  // Structure: { pnr, name, age, gender, status, berthNumber?, berthType?, racSlot?, wlPosition? }
  // When not null, shows the result card
  const [passenger, setPassenger] = useState(null);

  // searched: Boolean flag indicating user has attempted a search
  // Used to show "no ticket found" state (not error, just no results)
  const [searched, setSearched] = useState(false);

  // cancelSuccess: Message shown after successful cancellation
  // Includes promotion info if available
  const [cancelSuccess, setCancelSuccess] = useState(null);

  // useBookingHistory hook: Provides removeBooking() to delete from localStorage
  const { removeBooking } = useBookingHistory();

  // ===== EFFECTS =====

  /**
   * On component mount: Check if PNR was passed via navigation state
   * If so, pre-fill the input and auto-search
   */
  useEffect(() => {
    if (location.state?.pnr) {
      const pnr = location.state.pnr;
      setpnrInput(pnr);
      
      // Auto-search with the pre-filled PNR
      // We need to use async IIFE since useEffect can't be async directly
      (async () => {
        try {
          setLoading(true);
          setError(null);
          const response = await getPNRStatus(pnr);
          setPassenger(response.passenger);
          setSearched(true);
        } catch (err) {
          setError(err.message || 'Failed to fetch ticket status');
          setSearched(true);
        } finally {
          setLoading(false);
        }
      })();
    }
  }, [location.state?.pnr]);

  // ===== EVENT HANDLERS =====

  /**
   * Handle PNR input change
   * Only allows digits (0-9), ignores other characters
   * Max length 6 digits
   */
  const handlePNRChange = (e) => {
    // Extract only numeric digits from input
    const value = e.target.value.replace(/\D/g, '');

    // Limit to 6 digits maximum
    if (value.length <= 6) {
      setpnrInput(value);
    }

    // Clear errors when user starts typing
    setError(null);
    setSearched(false);
  };

  /**
   * Validate PNR format
   * Must be exactly 6 digits
   */
  const validatePNR = (pnr) => {
    if (!pnr || pnr.length !== 6) {
      setError('PNR must be exactly 6 digits');
      return false;
    }
    return true;
  };

  /**
   * Handle search button click
   * Validates PNR and calls API
   */
  const handleSearch = async () => {
    setError(null);
    setSearched(false);

    // Validate format first
    if (!validatePNR(pnrInput)) {
      return;
    }

    // Set loading and make API call
    setLoading(true);

    try {
      // Call API to fetch ticket details
      const result = await getPNRStatus(pnrInput);

      // Set result and mark as searched
      setPassenger(result.passenger);
      setSearched(true);
    } catch (err) {
      // Check if error is 404 (not found)
      if (err.message && err.message.includes('404')) {
        setError('No ticket found for this PNR');
      } else {
        setError(err.message || 'Failed to fetch ticket status');
      }
      setSearched(true);
    } finally {
      // Always clear loading state
      setLoading(false);
    }
  };

  /**
   * Handle Enter key press in input field
   * Triggers search when user presses Enter
   */
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && pnrInput.length === 6) {
      handleSearch();
    }
  };

  /**
   * Handle cancel ticket button click
   * Asks for confirmation before cancelling
   */
  const handleCancelTicket = async () => {
    // Show confirmation dialog
    const confirmed = window.confirm(
      `Are you sure you want to cancel PNR ${passenger.pnr}?\n\nThis action cannot be undone.`
    );

    if (!confirmed) {
      return; // User cancelled the action
    }

    // Start cancellation process
    setLoading(true);
    setError(null);

    try {
      // Call API to cancel ticket
      const result = await cancelTicket(passenger.pnr);

      // Remove from localStorage
      removeBooking(passenger.pnr);

      // Show success message with promotion info if any
      let successMsg = `✅ Ticket PNR ${passenger.pnr} has been cancelled successfully.`;

      if (result.promotions && result.promotions.length > 0) {
        successMsg += `\n\n🎯 Promotion Chain Triggered:\n${result.promotions
          .map((p) => `  • PNR ${p.pnr}: ${p.fromStatus} → ${p.toStatus}`)
          .join('\n')}`;
      }

      // Clear results and show success
      setPassenger(null);
      setCancelSuccess(result);
      setpnrInput('');
      setSearched(false);
    } catch (err) {
      // Show error if cancellation fails
      setError(err.message || 'Failed to cancel ticket');
    } finally {
      // Always clear loading state
      setLoading(false);
    }
  };

  /**
   * Reset the page to search again
   * Called from success message or by user
   */
  const handleReset = () => {
    setPassenger(null);
    setCancelSuccess(null);
    setError(null);
    setpnrInput('');
    setSearched(false);
  };

  // ===== RENDER: CANCELLATION SUCCESS STATE =====

  if (cancelSuccess) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 py-8 px-4 flex items-center justify-center">
        <div className="max-w-md w-full">
          {/* Success card */}
          <div className="bg-white rounded-lg shadow-xl p-8 text-center">
            {/* Green checkmark icon */}
            <div className="flex justify-center mb-6">
              <CheckCircle2 className="w-16 h-16 text-green-500" />
            </div>

            {/* Heading */}
            <h1 className="text-2xl font-bold text-gray-800 mb-2">Cancelled!</h1>
            <p className="text-gray-600 mb-6">Your ticket has been cancelled successfully.</p>

            {/* Cancellation details */}
            <div className="bg-gray-50 rounded-lg p-4 mb-6 text-sm text-gray-700">
              <p className="font-mono text-lg font-bold text-indigo-600 mb-2">
                {cancelSuccess.message}
              </p>
            </div>

            {/* Promotions section (if any) */}
            {cancelSuccess.promotions && cancelSuccess.promotions.length > 0 && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                <p className="font-semibold text-green-800 mb-2">
                  🎯 Promotion Chain Triggered ({cancelSuccess.promotions.length})
                </p>
                <div className="space-y-1 text-sm text-green-700">
                  {cancelSuccess.promotions.map((promo, idx) => (
                    <p key={idx}>
                      • PNR {promo.pnr}: {promo.fromStatus} → {promo.toStatus}
                    </p>
                  ))}
                </div>
              </div>
            )}

            {/* Search again button */}
            <button
              onClick={handleReset}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition"
            >
              Search Another PNR
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ===== RENDER: TICKET DETAILS STATE =====

  if (passenger) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 py-8 px-4 flex items-center justify-center">
        <div className="max-w-md w-full">
          {/* Ticket details card */}
          <div className="bg-white rounded-lg shadow-xl p-8">
            {/* Header with status badge */}
            <div className="flex justify-between items-start mb-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-800">Ticket Details</h1>
                <p className="text-sm text-gray-600 mt-1">PNR {passenger.pnr}</p>
              </div>
              <StatusBadge status={passenger.status} />
            </div>

            {/* Passenger name (prominent) */}
            <div className="mb-6 pb-6 border-b border-gray-200">
              <p className="text-sm text-gray-600 mb-2">Passenger Name</p>
              <p className="text-3xl font-bold text-gray-800">{passenger.name}</p>
            </div>

            {/* Details grid */}
            <div className="space-y-4 mb-6">
              {/* PNR in monospace */}
              <div className="flex justify-between items-start">
                <span className="text-gray-600 font-semibold">PNR</span>
                <span className="font-mono text-lg font-bold text-indigo-600">
                  {passenger.pnr}
                </span>
              </div>

              {/* Age and Gender */}
              <div className="flex justify-between items-start">
                <span className="text-gray-600 font-semibold">Age / Gender</span>
                <span className="text-gray-800">
                  {passenger.age} / {formatGender(passenger.gender)}
                </span>
              </div>

              {/* Status */}
              <div className="flex justify-between items-start">
                <span className="text-gray-600 font-semibold">Status</span>
                <span>
                  <StatusBadge status={passenger.status} />
                </span>
              </div>

              {/* Berth information */}
              <div className="flex justify-between items-start">
                <span className="text-gray-600 font-semibold">Seat Assignment</span>
                <span className="text-right font-semibold text-indigo-600">
                  {formatBerthInfo(passenger)}
                </span>
              </div>
            </div>

            {/* Divider */}
            <div className="border-t border-gray-200 my-6"></div>

            {/* Status-specific information */}
            {passenger.status === 'WAITLIST' && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <p className="text-blue-800 text-sm">
                  ℹ️ You will be automatically promoted when a passenger cancels.
                </p>
              </div>
            )}

            {passenger.status === 'RAC' && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
                <p className="text-amber-800 text-sm">
                  ℹ️ You share a side-lower berth. You'll get a full berth if a passenger
                  cancels.
                </p>
              </div>
            )}

            {/* Cancel ticket button */}
            <button
              onClick={handleCancelTicket}
              disabled={loading}
              className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg transition border-2 border-red-600 disabled:opacity-50 disabled:cursor-not-allowed mb-3"
            >
              {loading ? 'Cancelling...' : '❌ Cancel This Ticket'}
            </button>

            {/* Search another button */}
            <button
              onClick={handleReset}
              disabled={loading}
              className="w-full bg-gray-600 hover:bg-gray-700 text-white font-semibold py-2 px-4 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Search Another PNR
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ===== RENDER: NOT FOUND STATE =====

  if (searched && !passenger && !error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 py-8 px-4 flex items-center justify-center">
        <div className="max-w-md w-full text-center">
          {/* Empty state card */}
          <div className="bg-white rounded-lg shadow-lg p-8">
            {/* Train icon */}
            <div className="flex justify-center mb-6">
              <Train className="w-16 h-16 text-gray-400" />
            </div>

            {/* Message */}
            <h2 className="text-xl font-bold text-gray-800 mb-2">No Ticket Found</h2>
            <p className="text-gray-600 mb-6">
              Double-check your PNR number and try again.
            </p>

            {/* Back to search button */}
            <button
              onClick={handleReset}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ===== RENDER: SEARCH FORM STATE =====

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 py-8 px-4 flex items-center justify-center">
      <div className="max-w-md w-full">
        {/* Search card */}
        <div className="bg-white rounded-lg shadow-xl p-8">
          {/* Header */}
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Check PNR Status</h1>
          <p className="text-gray-600 mb-8">Enter your 6-digit PNR number</p>

          {/* Error message (if any) */}
          {error && <ErrorMessage message={error} />}

          {/* Loading spinner overlay */}
          {loading && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 rounded">
              <LoadingSpinner size="lg" message="Searching for ticket..." />
            </div>
          )}

          {/* Search input group */}
          <div className="flex gap-2 mb-6">
            {/* PNR input field */}
            <input
              type="text"
              inputMode="numeric"
              value={pnrInput}
              onChange={handlePNRChange}
              onKeyPress={handleKeyPress}
              placeholder="Enter PNR (e.g. 123456)"
              maxLength="6"
              disabled={loading}
              className={`flex-1 px-4 py-3 border-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition ${
                pnrInput.length === 6
                  ? 'border-green-300 bg-green-50'
                  : 'border-gray-300 bg-white'
              } disabled:bg-gray-100 disabled:cursor-not-allowed`}
            />

            {/* Search button */}
            <button
              onClick={handleSearch}
              disabled={loading || pnrInput.length !== 6}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl"
            >
              🔍 Check
            </button>
          </div>

          {/* Hint text */}
          <p className="text-xs text-gray-500">
            💡 Tip: Press Enter to search quickly
          </p>

          {/* Info cards */}
          <div className="mt-8 space-y-4 pt-8 border-t border-gray-200">
            {/* Quick info */}
            <div className="bg-indigo-50 border-l-4 border-indigo-600 p-4 rounded">
              <p className="text-sm font-semibold text-indigo-900 mb-2">📱 What is a PNR?</p>
              <p className="text-xs text-indigo-800">
                Passenger Name Record (PNR) is a unique 6-digit code assigned to each booking.
                You can find it in your confirmation email or booking details.
              </p>
            </div>

            {/* What you can do */}
            <div className="bg-blue-50 border-l-4 border-blue-600 p-4 rounded">
              <p className="text-sm font-semibold text-blue-900 mb-2">✨ You can:</p>
              <ul className="text-xs text-blue-800 space-y-1">
                <li>✓ View your ticket status</li>
                <li>✓ Check your seat assignment</li>
                <li>✓ Cancel your ticket</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
