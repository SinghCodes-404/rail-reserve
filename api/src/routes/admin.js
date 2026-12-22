const router = require('express').Router();
const adminController = require('../controllers/adminController');

router.post('/reset', adminController.resetSystem);

module.exports = router;
