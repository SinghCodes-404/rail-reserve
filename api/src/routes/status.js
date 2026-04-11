/**
 * Status Routes
 * ==============
 * Handles all status queries, chart retrieval, and availability summaries.
 * 
 * Endpoints:
 *   GET /status/:pnr  - Get PNR status
 *   GET /chart        - Get full train chart
 *   GET /summary      - Get availability summary
 */

const router = require('express').Router();
const statusController = require('../controllers/statusController');

/**
 * GET /status/:pnr
 * Get passenger booking status by PNR
 * 
 * URL parameters:
 *   pnr - Passenger Name Record (6 digits)
 * 
 * Responses:
 *   200: { success: true, passenger: { name, age, gender, preference, status, ... }, queriedAt: ISO }
 *   400: { error: "Invalid PNR format" }
 *   404: { error: "PNR not found" }
 *   503: { error: "Status service unavailable", reason: "..." }
 */
router.get('/status/:pnr', statusController.getPNRStatus);

/**
 * GET /chart
 * Get complete train chart with all bookings
 * 
 * Responses:
 *   200: { 
 *     success: true, 
 *     confirmed: [...], 
 *     rac: [...], 
 *     waitlist: [...],
 *     generatedAt: ISO,
 *     stats: { confirmedCount, racCount, waitlistCount, totalBookings }
 *   }
 *   503: { error: "Chart service unavailable", reason: "..." }
 */
router.get('/chart', statusController.getChart);

/**
 * GET /summary
 * Get availability and occupancy summary
 * 
 * Responses:
 *   200: {
 *     success: true,
 *     availableBerths: 10,
 *     racOccupied: 8,
 *     racTotal: 18,
 *     wlOccupied: 5,
 *     wlTotal: 10,
 *     totalCapacity: 40,
 *     occupancyRate: { berths: {...}, rac: {...}, waitlist: {...} },
 *     timestamp: ISO
 *   }
 *   503: { error: "Summary service unavailable", reason: "..." }
 */
router.get('/summary', statusController.getSummary);

module.exports = router;
