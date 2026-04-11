// Utility functions for formatting data
// Pure helper functions with no side effects
// Used across components for consistent data display

/**
 * Format berth information based on passenger booking status
 * @param {Object} passenger - Passenger object
 * Returns formatted string like "Berth 5 (Lower)" or "RAC Slot 2" or "WL Position 1"
 */
export const formatBerthInfo = (passenger) => {
  // Passenger is CONFIRMED with a berth assignment
  if (passenger.status === 'CONFIRMED' && passenger.berthNumber) {
    // Get berth type (LOWER, MIDDLE, UPPER)
    const type = passenger.berthType || 'Unknown';
    return `Berth ${passenger.berthNumber} (${type})`;
  }

  // Passenger is in RAC (Railway Assistance Center)
  if (passenger.status === 'RAC' && passenger.racSlot) {
    return `RAC Slot ${passenger.racSlot}`;
  }

  // Passenger is on WAITLIST
  if (passenger.status === 'WAITLIST' && passenger.wlPosition) {
    return `WL Position ${passenger.wlPosition}`;
  }

  // Fallback if data is incomplete
  return 'No berth assigned';
};

/**
 * Format gender code to readable name
 * @param {string} gender - "M" or "F"
 * Returns "Male" or "Female"
 */
export const formatGender = (gender) => {
  const genderMap = {
    M: 'Male',
    F: 'Female',
  };
  return genderMap[gender] || gender;
};

/**
 * Format status code to readable name
 * @param {string} status - "CONFIRMED", "RAC", or "WAITLIST"
 * Returns human-readable status
 */
export const formatStatus = (status) => {
  const statusMap = {
    CONFIRMED: 'Confirmed',
    RAC: 'RAC',
    WAITLIST: 'Waiting List',
  };
  return statusMap[status] || status;
};

/**
 * Get Tailwind CSS classes for status badge colour
 * @param {string} status - "CONFIRMED", "RAC", or "WAITLIST"
 * Returns Tailwind classes: "bg-X text-Y"
 * Used in StatusBadge component
 */
export const getStatusColor = (status) => {
  const colorMap = {
    CONFIRMED: 'bg-green-100 text-green-800',  // Green for confirmed
    RAC: 'bg-yellow-100 text-yellow-800',      // Yellow for RAC (waiting)
    WAITLIST: 'bg-red-100 text-red-800',       // Red for waitlist (not booked)
  };
  return colorMap[status] || 'bg-gray-100 text-gray-800';
};

export const formatters = {
  formatBerthInfo,
  formatGender,
  formatStatus,
  getStatusColor,
};

