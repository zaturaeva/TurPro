const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const validateBooking = require('../validators/bookingValidator');

router.post('/', validateBooking, bookingController.createBooking);
router.get('/', bookingController.findMyBookings);
router.get('/search', bookingController.findBooking);

module.exports = router;
