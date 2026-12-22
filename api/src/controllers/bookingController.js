const engineService = require('../services/engineService');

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

async function bookTicket(req, res) {
    try {
        const { name, age, gender, preference } = req.body;

        const nameValidation = validateName(name);
        if (!nameValidation.valid) {
            return res.status(400).json({
                error: nameValidation.error,
                field: 'name'
            });
        }

        const ageValidation = validateAge(age);
        if (!ageValidation.valid) {
            return res.status(400).json({
                error: ageValidation.error,
                field: 'age'
            });
        }

        const genderValidation = validateGender(gender);
        if (!genderValidation.valid) {
            return res.status(400).json({
                error: genderValidation.error,
                field: 'gender'
            });
        }

        const preferenceValidation = validatePreference(preference);
        if (!preferenceValidation.valid) {
            return res.status(400).json({
                error: preferenceValidation.error,
                field: 'preference'
            });
        }

        const result = await engineService.bookTicket({
            name: nameValidation.value,
            age: ageValidation.value,
            gender: genderValidation.value,
            preference: preferenceValidation.value
        });

        if (result.success) {
            if (result.status === 'CONFIRMED') {
                res.status(201).json(result);
            } else if (result.status === 'RAC' || result.status === 'WAITLIST') {
                res.status(202).json(result);
            } else {
                res.status(201).json(result);
            }
        } else {
            res.status(422).json(result);
        }
    } catch (err) {
        console.error('[BookingController] bookTicket error:', err.message);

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

async function cancelTicket(req, res) {
    try {
        const { pnr } = req.params;

        const pnrValidation = validatePNR(pnr);
        if (!pnrValidation.valid) {
            return res.status(400).json({
                error: pnrValidation.error,
                field: 'pnr'
            });
        }

        const result = await engineService.cancelTicket(pnrValidation.value);

        if (result.success) {
            res.status(200).json({
                success: true,
                message: result.message,
                pnr: pnrValidation.value,
                promotions: result.promotions || []
            });
        } else {
            if (result.error && result.error.toLowerCase().includes('not found')) {
                res.status(404).json({
                    error: 'PNR not found',
                    pnr: pnrValidation.value
                });
            } else {
                res.status(400).json({
                    error: result.error || 'Cancellation failed',
                    pnr: pnrValidation.value
                });
            }
        }
    } catch (err) {
        console.error('[BookingController] cancelTicket error:', err.message);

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

module.exports = {
    bookTicket,
    cancelTicket
};
