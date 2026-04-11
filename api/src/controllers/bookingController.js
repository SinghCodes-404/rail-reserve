/*
 * ============================================================================
 * FILE: api/src/controllers/bookingController.js
 * DESCRIPTION: Booking operations controller - handles ticket booking and cancellation
 *
 * This controller manages:
 * 1. Input validation (name, age, gender, preference)
 * 2. Communication with engineService
 * 3. Error handling and response formatting
 * 4. HTTP status codes
 *
 * ============================================================================
 */

const engineService = require('../services/engineService');

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

/**
 * Validates passenger name
 * Requirements: required, string, 2-50 characters
 */
function validateName(name) {
    if (!name) {
        return { valid: false, error: 'Name is required' };
    }
    if (typeof name !== 'string') {
        return { valid: false, error: 'Name must be a string' };
    }
    const trimmed = name.trim();
    if (trimmed.length < 2) {
        return { valid: false, error: 'Name must be at least 2 characters' };
    }
    if (trimmed.length > 50) {
        return { valid: false, error: 'Name must not exceed 50 characters' };
    }
    return { valid: true, value: trimmed };
}

/**
 * Validates passenger age
 * Requirements: required, integer, 1-120
 */
function validateAge(age) {
    if (age === undefined || age === null || age === '') {
        return { valid: false, error: 'Age is required' };
    }
    
    const ageNum = Number(age);
    if (!Number.isInteger(ageNum)) {
        return { valid: false, error: 'Age must be an integer' };
    }
    if (ageNum < 1 || ageNum > 120) {
        return { valid: false, error: 'Age must be between 1 and 120' };
    }
    return { valid: true, value: ageNum };
}

/**
 * Validates passenger gender
 * Requirements: required, "M" or "F"
 */
function validateGender(gender) {
    if (!gender) {
        return { valid: false, error: 'Gender is required' };
    }
    if (typeof gender !== 'string') {
        return { valid: false, error: 'Gender must be a string' };
    }
    const upper = gender.toUpperCase();
    if (upper !== 'M' && upper !== 'F') {
        return { valid: false, error: 'Gender must be "M" or "F"' };
    }
    return { valid: true, value: upper };
}

/**
 * Validates berth preference
 * Requirements: required, "LOWER", "MIDDLE", or "UPPER"
 */
function validatePreference(preference) {
    if (!preference) {
        return { valid: false, error: 'Preference is required' };
    }
    if (typeof preference !== 'string') {
        return { valid: false, error: 'Preference must be a string' };
    }
    const upper = preference.toUpperCase();
    if (upper !== 'LOWER' && upper !== 'MIDDLE' && upper !== 'UPPER') {
        return { valid: false, error: 'Preference must be "LOWER", "MIDDLE", or "UPPER"' };
    }
    return { valid: true, value: upper };
}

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
 * bookTicket(req, res): Book a new ticket
 *
 * Request body: { name, age, gender, preference }
 * Response codes:
 *   201: Ticket booked successfully
 *   400: Validation error
 *   503: Engine unavailable
 */
async function bookTicket(req, res) {
    try {
        const { name, age, gender, preference } = req.body;

        // ====================================================================
        // VALIDATION STAGE
        // ====================================================================

        // Validate name
        const nameValidation = validateName(name);
        if (!nameValidation.valid) {
            return res.status(400).json({
                error: nameValidation.error,
                field: 'name'
            });
        }

        // Validate age
        const ageValidation = validateAge(age);
        if (!ageValidation.valid) {
            return res.status(400).json({
                error: ageValidation.error,
                field: 'age'
            });
        }

        // Validate gender
        const genderValidation = validateGender(gender);
        if (!genderValidation.valid) {
            return res.status(400).json({
                error: genderValidation.error,
                field: 'gender'
            });
        }

        // Validate preference
        const preferenceValidation = validatePreference(preference);
        if (!preferenceValidation.valid) {
            return res.status(400).json({
                error: preferenceValidation.error,
                field: 'preference'
            });
        }

        // ====================================================================
        // ENGINE CALL
        // ====================================================================

        const result = await engineService.bookTicket({
            name: nameValidation.value,
            age: ageValidation.value,
            gender: genderValidation.value,
            preference: preferenceValidation.value
        });

        // ====================================================================
        // RESPONSE HANDLING
        // ====================================================================

        if (result.success) {
            if (result.status === 'CONFIRMED') {
                // Berth assigned — 201 Created
                res.status(201).json(result);
            } else if (result.status === 'RAC' || result.status === 'WAITLIST') {
                // Accepted but not yet confirmed — 202 Accepted
                res.status(202).json(result);
            } else {
                res.status(201).json(result);
            }
        } else {
            // All lists full — booking was not accepted
            res.status(422).json(result);
        }

    } catch (err) {
        // Log the error for debugging
        console.error('[BookingController] bookTicket error:', err.message);

        // Return clean error message to client
        if (err.message.includes('Engine process not running')) {
            res.status(503).json({
                error: 'Booking engine unavailable',
                reason: 'Service temporarily unavailable'
            });
        } else if (err.message.includes('timeout')) {
            res.status(503).json({
                error: 'Booking engine unavailable',
                reason: 'Request timeout'
            });
        } else {
            res.status(503).json({
                error: 'Booking engine unavailable',
                reason: 'Internal error'
            });
        }
    }
}

/**
 * cancelTicket(req, res): Cancel an existing booking
 *
 * Request params: pnr (6-digit string)
 * Response codes:
 *   200: Ticket cancelled successfully
 *   400: Invalid PNR format
 *   404: PNR not found
 *   503: Engine unavailable
 */
async function cancelTicket(req, res) {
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

        const result = await engineService.cancelTicket(pnrValidation.value);

        // ====================================================================
        // RESPONSE HANDLING
        // ====================================================================

        if (result.success) {
            // Cancellation successful
            res.status(200).json({
                success: true,
                message: result.message,
                pnr: pnrValidation.value,
                promotions: result.promotions || []
            });
        } else {
            // Check if it's a "not found" error
            if (result.error && result.error.toLowerCase().includes('not found')) {
                res.status(404).json({
                    error: 'PNR not found',
                    pnr: pnrValidation.value
                });
            } else {
                // Some other error
                res.status(400).json({
                    error: result.error || 'Cancellation failed',
                    pnr: pnrValidation.value
                });
            }
        }

    } catch (err) {
        // Log the error for debugging
        console.error('[BookingController] cancelTicket error:', err.message);

        // Return clean error message to client
        if (err.message.includes('Engine process not running')) {
            res.status(503).json({
                error: 'Booking engine unavailable',
                reason: 'Service temporarily unavailable'
            });
        } else if (err.message.includes('timeout')) {
            res.status(503).json({
                error: 'Booking engine unavailable',
                reason: 'Request timeout'
            });
        } else {
            res.status(503).json({
                error: 'Booking engine unavailable',
                reason: 'Internal error'
            });
        }
    }
}

// ============================================================================
// MODULE EXPORTS
// ============================================================================

module.exports = {
    bookTicket,
    cancelTicket
};
