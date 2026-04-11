// Booking API functions
// Calls to /api/booking/* endpoints for ticket booking and cancellation

import client from './client';

/**
 * Book a new ticket
 * @param {Object} bookingData - { name, age, gender, preference }
 * @returns {Promise<Object>} - { pnr, status, berthNumber?, berthType?, racSlot?, wlPosition? }
 */
export const bookTicket = async (bookingData) => {
  try {
    const response = await client.post('/booking/book', bookingData);
    return response;
  } catch (error) {
    console.error('❌ Failed to book ticket:', error.message);
    throw error;
  }
};

/**
 * Cancel a booked ticket
 * @param {string} pnr - 6-digit PNR code
 * @returns {Promise<Object>} - { message, promotions }
 */
export const cancelTicket = async (pnr) => {
  try {
    const response = await client.delete(`/booking/cancel/${pnr}`);
    return response;
  } catch (error) {
    console.error(`❌ Failed to cancel ticket ${pnr}:`, error.message);
    throw error;
  }
};

