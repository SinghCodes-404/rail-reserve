const router = require('express').Router();
const statusController = require('../controllers/statusController');

router.get('/status/:pnr', statusController.getPNRStatus);

router.get('/chart', statusController.getChart);

router.get('/summary', statusController.getSummary);

module.exports = router;
