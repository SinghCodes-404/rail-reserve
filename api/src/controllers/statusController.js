const engineService = require('../services/engineService');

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

async function getPNRStatus(req, res) {
    try {
        const { pnr } = req.params;

        const pnrValidation = validatePNR(pnr);
        if (!pnrValidation.valid) {
            return res.status(400).json({
                error: pnrValidation.error,
                field: 'pnr'
            });
        }

        const result = await engineService.getPNRStatus(pnrValidation.value);

        if (result.success && result.passenger) {
            res.status(200).json({
                success: true,
                passenger: result.passenger,
                queriedAt: new Date().toISOString()
            });
        } else {
            res.status(404).json({
                error: 'PNR not found',
                pnr: pnrValidation.value
            });
        }
    } catch (err) {
        console.error('[StatusController] getPNRStatus error:', err.message);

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

async function getChart(req, res) {
    try {
        const result = await engineService.getChart();

        if (result.success) {
            res.status(200).json({
                success: true,
                confirmed: result.confirmed || [],
                rac: result.rac || [],
                waitlist: result.waitlist || [],
                generatedAt: new Date().toISOString(),
                stats: {
                    confirmedOccupied: (result.confirmed || []).filter(b => b.occupied).length,
                    confirmedTotal: 32,
                    racOccupied: (result.rac || []).length,
                    racTotal: 18,
                    wlOccupied: (result.waitlist || []).length,
                    wlTotal: 10
                }
            });
        } else {
            res.status(503).json({
                error: 'Chart retrieval failed',
                reason: result.error || 'Unknown error'
            });
        }
    } catch (err) {
        console.error('[StatusController] getChart error:', err.message);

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

async function getSummary(req, res) {
    try {
        const result = await engineService.getSummary();

        if (result.success) {
            const totalCap = result.totalCapacity || 32;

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
            res.status(503).json({
                error: 'Summary retrieval failed',
                reason: result.error || 'Unknown error'
            });
        }
    } catch (err) {
        console.error('[StatusController] getSummary error:', err.message);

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

module.exports = {
    getPNRStatus,
    getChart,
    getSummary
};
