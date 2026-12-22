const router = require('express').Router();
const bookingController = require('../controllers/bookingController');

router.post('/book', bookingController.bookTicket);

router.delete('/cancel/:pnr', bookingController.cancelTicket);

module.exports = router;
