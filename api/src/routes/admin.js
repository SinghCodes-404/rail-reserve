/**
 * Admin Routes
 * =============
 * Provides system administration endpoints (for demo/testing only).
 *
 * Endpoints:
 *   POST /reset   — Clear all bookings and reinitialize engine state
 */

const router = require('express').Router();
const adminController = require('../controllers/adminController');

/**
 * POST /reset
 * Clears all active bookings and resets engine to initial state.
 *
 * Responses:
 *   200: { success: true, message: "...", timestamp: "..." }
 *   503: { error: "Booking engine unavailable", reason: "..." }
 */
router.post('/reset', adminController.resetSystem);

module.exports = router;
