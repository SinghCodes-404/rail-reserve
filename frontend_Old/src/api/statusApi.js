// Status API functions
// Calls to /api/status/* endpoints for availability queries and train chart

import client from './client';

/**
 * Get current availability summary
 * Used by: Navbar (live counter), availability displays
 * @returns {Promise<Object>} - { availableBerths, racOccupied, racTotal, wlOccupied, wlTotal, totalCapacity }
 */
export const getSummary = async () => {
  try {
    const response = await client.get('/status/summary');
    return response;
  } catch (error) {
    console.error('❌ Failed to fetch availability summary:', error.message);
    throw error;
  }
};

/**
 * Get PNR status and passenger details
 * @param {string} pnr - 6-digit PNR code
 * @returns {Promise<Object>} - { passenger: { name, age, gender, status, berthNumber?, berthType?, racSlot?, wlPosition?, pnr } }
 */
export const getPNRStatus = async (pnr) => {
  try {
    const response = await client.get(`/status/status/${pnr}`);
    return response;
  } catch (error) {
    console.error(`❌ Failed to fetch status for PNR ${pnr}:`, error.message);
    throw error;
  }
};

/**
 * Get complete train chart
 * Shows all confirmed berths, RAC seats, and waitlist positions
 * @returns {Promise<Object>} - { confirmed: [], rac: [], waitlist: [], generatedAt }
 */
export const getChart = async () => {
  try {
    const response = await client.get('/status/chart');
    return response;
  } catch (error) {
    console.error('❌ Failed to fetch train chart:', error.message);
    throw error;
  }
};

