// Status badge component
// Displays passenger booking status with colour coding:
//   - CONFIRMED (green): Passenger has a confirmed berth
//   - RAC (yellow): Railway Assistance Center (waiting for cancellation)
//   - WAITLIST (red): On waitlist for future availability
// Props: { status }

import { getStatusColor, formatStatus } from '../../utils/formatters';

export default function StatusBadge({ status }) {
  // Get Tailwind CSS classes for the badge background and text colour
  // Example: "bg-green-100 text-green-800" for CONFIRMED
  const colorClasses = getStatusColor(status);

  // Get human-readable status text
  // Example: "CONFIRMED" becomes "Confirmed"
  const statusLabel = formatStatus(status);

  // Determine the dot className based on status
  // Uses Tailwind CSS classes for consistency with the badge style
  const dotClasses = {
    CONFIRMED: 'bg-green-600',    // Green dot for confirmed
    RAC: 'bg-yellow-600',         // Yellow/Amber dot for RAC
    WAITLIST: 'bg-red-600',       // Red dot for waitlist
  }[status] || 'bg-gray-600';     // Gray dot as fallback

  return (
    // Render a pill-shaped badge with padding and rounded corners
    // The colorClasses prop provides background and text colour
    <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${colorClasses}`}>
      {/* Render a small coloured dot before the status text */}
      {/* The dot is a circle (w-2 h-2) with Tailwind background colour */}
      <span
        className={`w-2 h-2 rounded-full ${dotClasses}`}
        title={`Status: ${statusLabel}`}
      />

      {/* Render the status label text (e.g., "Confirmed", "RAC", "Waiting List") */}
      {statusLabel}
    </span>
  );
}
