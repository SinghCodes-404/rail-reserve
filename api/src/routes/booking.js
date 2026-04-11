/**
 * Booking Routes
 * ===============
 * Handles all ticket booking and cancellation operations.
 * 
 * Endpoints:
 *   POST   /book          - Book a new ticket
 *   DELETE /cancel/:pnr   - Cancel an existing booking
 */

const router = require('express').Router();
const bookingController = require('../controllers/bookingController');

/**
 * POST /book
 * Book a new ticket
 * 
 * Request body:
 *   {
 *     "name": "John Doe",
 *     "age": 28,
 *     "gender": "M",
 *     "preference": "LOWER"
 *   }
 * 
 * Responses:
 *   201: { success: true, pnr: "123456", status: "CONFIRMED", berthNumber: 15, ... }
 *   400: { error: "...", field: "name" }
 *   503: { error: "Booking engine unavailable", reason: "..." }
 */
router.post('/book', bookingController.bookTicket);

/**
 * DELETE /cancel/:pnr
 * Cancel a booking by PNR (6-digit code)
 * 
 * URL parameters:
 *   pnr - Passenger Name Record (6 digits)
 * 
 * Responses:
 *   200: { success: true, message: "...", pnr: "123456", promotions: [...] }
 *   400: { error: "Invalid PNR format" }
 *   404: { error: "PNR not found" }
 *   503: { error: "Cancellation service unavailable", reason: "..." }
 */
router.delete('/cancel/:pnr', bookingController.cancelTicket);

module.exports = router;
