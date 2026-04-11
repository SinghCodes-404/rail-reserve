import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Ticket, RefreshCw, Trash2, CheckCircle2 } from 'lucide-react';
import { useBookingHistory } from '../hooks/useBookingHistory';
import { getPNRStatus } from '../api/statusApi';
import StatusBadge from '../components/ui/StatusBadge';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { formatBerthInfo, formatGender } from '../utils/formatters';

export default function BookingHistory() {
  const navigate = useNavigate();
  const { history, removeBooking, clearHistory } = useBookingHistory();
  
  // State: Store live statuses (local, not persisted to localStorage)
  const [liveStatuses, setLiveStatuses] = useState({});
  const [syncing, setSyncing] = useState(true);

  // On mount: Sync live statuses for all bookings from the API
  useEffect(() => {
    const syncLiveStatuses = async () => {
      if (history.length === 0) {
        setSyncing(false);
        return;
      }

      try {
        setSyncing(true);

        // Call getPNRStatus for each PNR in parallel using Promise.allSettled
        // We use allSettled instead of all() so that if one API call fails,
        // others still complete and we get partial results
        const results = await Promise.allSettled(
          history.map((booking) => getPNRStatus(booking.pnr))
        );

        // Build a map of PNR → live status
        // We update local state (liveStatuses) but NOT localStorage
        // Reason: localStorage contains the historical record (what user booked),
        // while liveStatuses shows the current/live state (promotions/cancellations).
        // This separation allows users to see what they originally booked vs what happened.
        const statusMap = {};
        results.forEach((result, index) => {
          if (result.status === 'fulfilled' && result.value?.passenger) {
            const pnr = history[index].pnr;
            statusMap[pnr] = result.value.passenger.status;
          }
        });

        setLiveStatuses(statusMap);
      } catch (error) {
        // Silently fail - syncing is optional UX enhancement
        console.error('Failed to sync live statuses:', error);
      } finally {
        setSyncing(false);
      }
    };

    syncLiveStatuses();
  }, [history]);

  // Handler: Clear all history with confirmation
  const handleClearAll = () => {
    if (window.confirm('Are you sure you want to clear all booking history? This cannot be undone.')) {
      clearHistory();
    }
  };

  // Handler: Remove a booking with confirmation
  const handleRemoveBooking = (pnr) => {
    if (window.confirm(`Remove booking ${pnr} from history?`)) {
      removeBooking(pnr);
    }
  };

  // Handler: Navigate to status page with PNR pre-filled
  const handleCheckStatus = (pnr) => {
    navigate('/status', { state: { pnr } });
  };

  // Get display status: use live status if available, otherwise use stored status
  const getDisplayStatus = (booking) => {
    return liveStatuses[booking.pnr] || booking.status;
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-6xl mx-auto px-4">
          {/* Header Section */}
          <div className="flex items-start justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">My Booking History</h1>
              <p className="text-gray-600 mt-2">Tickets booked from this device (stored locally)</p>
            </div>

            {/* Clear All Button */}
            {history.length > 0 && (
              <button
                onClick={handleClearAll}
                className="px-4 py-2 border-2 border-red-500 text-red-600 font-semibold rounded-lg hover:bg-red-50 transition-colors"
              >
                Clear All History
              </button>
            )}
          </div>

          {/* Info Banner */}
          <div className="mb-8 p-4 bg-blue-50 border-l-4 border-blue-500 rounded-lg">
            <p className="text-blue-900 font-medium">
              ℹ️ History is saved in your browser only. Clearing browser data will remove this history.
            </p>
          </div>

          {/* Syncing Indicator */}
          {syncing && (
            <div className="mb-6 p-3 bg-indigo-50 border border-indigo-200 rounded-lg flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-indigo-600 animate-spin" />
              <span className="text-indigo-700 font-medium">Syncing live status...</span>
            </div>
          )}

          {/* Empty State */}
          {history.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20">
              <Ticket className="w-16 h-16 text-gray-400 mb-4" />
              <h2 className="text-2xl font-semibold text-gray-700 mb-2">No bookings yet</h2>
              <p className="text-gray-600 mb-6">Start by booking your first ticket!</p>
              <button
                onClick={() => navigate('/')}
                className="px-6 py-3 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition-colors"
              >
                Book Your First Ticket
              </button>
            </div>
          ) : (
            /* Booking Cards Grid */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {history.map((booking) => {
                const displayStatus = getDisplayStatus(booking);
                const bookedDate = new Date(booking.bookedAt).toLocaleString('en-IN');

                return (
                  <div
                    key={booking.pnr}
                    className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow p-6 border border-gray-200"
                  >
                    {/* Card Header: PNR and Status Badge */}
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Booking Reference</p>
                        <p className="text-2xl font-bold font-mono text-gray-900">{booking.pnr}</p>
                      </div>
                      <StatusBadge status={displayStatus} />
                    </div>

                    {/* Passenger Info */}
                    <div className="border-t border-gray-200 pt-4 mb-4">
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">{booking.name}</h3>
                      <div className="text-sm text-gray-600 space-y-1">
                        <p>Age: {booking.age}</p>
                        <p>Gender: {formatGender(booking.gender)}</p>
                        <p className="font-medium text-gray-900 mt-2">
                          {formatBerthInfo({
                            status: displayStatus,
                            berthNumber: booking.berthNumber,
                            berthType: booking.berthType,
                            racSlot: booking.racSlot,
                            wlPosition: booking.wlPosition,
                          })}
                        </p>
                      </div>
                    </div>

                    {/* Booking Timestamp */}
                    <div className="text-sm text-gray-600 mb-4">
                      <p>Booked at: {bookedDate}</p>
                    </div>

                    {/* Status Note (if promoted or special status) */}
                    {displayStatus !== booking.status && (
                      <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                        <p className="text-sm text-green-800">
                          Status updated! Promoted to <span className="font-semibold">{displayStatus}</span>
                        </p>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex gap-3">
                      <button
                        onClick={() => handleCheckStatus(booking.pnr)}
                        className="flex-1 px-4 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors"
                      >
                        Check Live Status
                      </button>
                      <button
                        onClick={() => handleRemoveBooking(booking.pnr)}
                        className="px-4 py-2 border-2 border-red-500 text-red-600 font-medium rounded-lg hover:bg-red-50 transition-colors flex items-center gap-2"
                      >
                        <Trash2 className="w-4 h-4" />
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
  );
}
