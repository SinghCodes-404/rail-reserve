/*
 * ============================================================================
 * FILE: api/src/controllers/statusController.js
 * DESCRIPTION: Status and inquiry controller - handles PNR status, chart, and summary queries
 *
 * This controller manages:
 * 1. PNR status queries
 * 2. Train chart retrieval
 * 3. Availability summary
 * 4. Input validation and error handling
 * 5. Response formatting with timestamps
 *
 * ============================================================================
 */

const engineService = require('../services/engineService');

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

/**
 * Validates PNR (6-digit string)
 * Requirements: exactly 6 digits
 */
function validatePNR(pnr) {
    if (!pnr) {
        return { valid: false, error: 'PNR is required' };
    }
    if (typeof pnr !== 'string') {
        return { valid: false, error: 'PNR must be a string' };
    }
    if (!/^\d{6}$/.test(pnr)) {
        return { valid: false, error: 'PNR must be exactly 6 digits' };
    }
    return { valid: true, value: pnr };
}

// ============================================================================
// PUBLIC CONTROLLER FUNCTIONS
// ============================================================================

/**
 * getPNRStatus(req, res): Get status of a specific PNR
 *
 * Request params: pnr (6-digit string)
 * Response codes:
 *   200: Status retrieved successfully
 *   400: Invalid PNR format
 *   404: PNR not found
 *   503: Engine unavailable
 */
async function getPNRStatus(req, res) {
    try {
        const { pnr } = req.params;

        // ====================================================================
        // VALIDATION STAGE
        // ====================================================================

        const pnrValidation = validatePNR(pnr);
        if (!pnrValidation.valid) {
            return res.status(400).json({
                error: pnrValidation.error,
                field: 'pnr'
            });
        }

        // ====================================================================
        // ENGINE CALL
        // ====================================================================

        const result = await engineService.getPNRStatus(pnrValidation.value);

        // ====================================================================
        // RESPONSE HANDLING
        // ====================================================================

        if (result.success && result.passenger) {
            // Status found
            res.status(200).json({
                success: true,
                passenger: result.passenger,
                queriedAt: new Date().toISOString()
            });
        } else {
            // Not found
            res.status(404).json({
                error: 'PNR not found',
                pnr: pnrValidation.value
            });
        }

    } catch (err) {
        // Log the error for debugging
        console.error('[StatusController] getPNRStatus error:', err.message);

        // Return clean error message to client
        if (err.message.includes('Engine process not running')) {
            res.status(503).json({
                error: 'Status service unavailable',
                reason: 'Service temporarily unavailable'
            });
        } else if (err.message.includes('timeout')) {
            res.status(503).json({
                error: 'Status service unavailable',
                reason: 'Request timeout'
            });
        } else {
            res.status(503).json({
                error: 'Status service unavailable',
                reason: 'Internal error'
            });
        }
    }
}

/**
 * getChart(req, res): Get the full train chart
 *
 * No params. Returns all confirmed, RAC, and waitlist passengers.
 * Response codes:
 *   200: Chart retrieved successfully
 *   503: Engine unavailable
 */
async function getChart(req, res) {
    try {
        // ====================================================================
        // ENGINE CALL
        // ====================================================================

        const result = await engineService.getChart();

        // ====================================================================
        // RESPONSE HANDLING
        // ====================================================================

        if (result.success) {
            // Chart retrieved
            res.status(200).json({
                success: true,
                confirmed: result.confirmed || [],
                rac: result.rac || [],
                waitlist: result.waitlist || [],
                generatedAt: new Date().toISOString(),
                stats: {
                    confirmedCount: (result.confirmed || []).length,
                    racCount: (result.rac || []).length,
                    waitlistCount: (result.waitlist || []).length,
                    totalBookings: (result.confirmed || []).length +
                                  (result.rac || []).length +
                                  (result.waitlist || []).length
                }
            });
        } else {
            // Error from engine
            res.status(503).json({
                error: 'Chart retrieval failed',
                reason: result.error || 'Unknown error'
            });
        }

    } catch (err) {
        // Log the error for debugging
        console.error('[StatusController] getChart error:', err.message);

        // Return clean error message to client
        if (err.message.includes('Engine process not running')) {
            res.status(503).json({
                error: 'Chart service unavailable',
                reason: 'Service temporarily unavailable'
            });
        } else if (err.message.includes('timeout')) {
            res.status(503).json({
                error: 'Chart service unavailable',
                reason: 'Request timeout'
            });
        } else {
            res.status(503).json({
                error: 'Chart service unavailable',
                reason: 'Internal error'
            });
        }
    }
}

/**
 * getSummary(req, res): Get availability summary
 *
 * No params. Returns berth availability and capacity information.
 * Response codes:
 *   200: Summary retrieved successfully
 *   503: Engine unavailable
 */
async function getSummary(req, res) {
    try {
        // ====================================================================
        // ENGINE CALL
        // ====================================================================

        const result = await engineService.getSummary();

        // ====================================================================
        // RESPONSE HANDLING
        // ====================================================================

        if (result.success) {
            const totalCap = result.totalCapacity || 32;
            // Summary retrieved
            res.status(200).json({
                success: true,
                availableBerths: result.availableBerths || 0,
                racOccupied: result.racOccupied || 0,
                racTotal: result.racTotal || 18,
                wlOccupied: result.wlOccupied || 0,
                wlTotal: result.wlTotal || 10,
                totalCapacity: totalCap,
                occupancyRate: {
                    berths: {
                        occupied: totalCap - (result.availableBerths || 0),
                        available: result.availableBerths || 0,
                        total: totalCap,
                        percentUsed: Math.round((1 - ((result.availableBerths || 0) / totalCap)) * 100)
                    },
                    rac: {
                        occupied: result.racOccupied || 0,
                        available: (result.racTotal || 18) - (result.racOccupied || 0),
                        total: result.racTotal || 18
                    },
                    waitlist: {
                        occupied: result.wlOccupied || 0,
                        available: (result.wlTotal || 10) - (result.wlOccupied || 0),
                        total: result.wlTotal || 10
                    }
                },
                timestamp: new Date().toISOString()
            });
        } else {
            // Error from engine
            res.status(503).json({
                error: 'Summary retrieval failed',
                reason: result.error || 'Unknown error'
            });
        }

    } catch (err) {
        // Log the error for debugging
        console.error('[StatusController] getSummary error:', err.message);

        // Return clean error message to client
        if (err.message.includes('Engine process not running')) {
            res.status(503).json({
                error: 'Summary service unavailable',
                reason: 'Service temporarily unavailable'
            });
        } else if (err.message.includes('timeout')) {
            res.status(503).json({
                error: 'Summary service unavailable',
                reason: 'Request timeout'
            });
        } else {
            res.status(503).json({
                error: 'Summary service unavailable',
                reason: 'Internal error'
            });
        }
    }
}

// ============================================================================
// MODULE EXPORTS
// ============================================================================

module.exports = {
    getPNRStatus,
    getChart,
    getSummary
};
