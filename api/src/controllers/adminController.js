const engineService = require('../services/engineService');

async function resetSystem(req, res) {
    try {
        const result = await engineService.resetEngine();

        if (result.success) {
            res.status(200).json({
                success: true,
                message: result.message,
                timestamp: new Date().toISOString()
            });
        } else {
            res.status(500).json({
                success: false,
                error: result.error || 'Reset failed'
            });
        }
    } catch (err) {
        console.error('[AdminController] resetSystem error:', err.message);

        if (err.message.includes('Engine process not running')) {
            res.status(503).json({ error: 'Booking engine unavailable', reason: 'Service temporarily unavailable' });
        } else if (err.message.includes('timeout')) {
            res.status(503).json({ error: 'Booking engine unavailable', reason: 'Request timeout' });
        } else {
            res.status(503).json({ error: 'Booking engine unavailable', reason: 'Internal error' });
        }
    }
}

module.exports = { resetSystem };
