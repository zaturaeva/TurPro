const express = require('express');

const regionRoutes = require('./regionRoutes');
const routeRoutes = require('./routeRoutes');
const catalogRoutes = require('./catalogRoutes');
const bookingRoutes = require('./bookingRoutes');
const subscriptionRoutes = require('./subscriptionRoutes');

const router = express.Router();

router.use('/regions', regionRoutes);
router.use('/routes', routeRoutes);
router.use('/', catalogRoutes);
router.use('/bookings', bookingRoutes);
router.use('/subscriptions', subscriptionRoutes);

module.exports = router;