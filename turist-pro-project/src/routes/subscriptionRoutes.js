const express = require('express');

const router = express.Router();

const subscriptionController =
    require('../controllers/subscriptionController');

const validateSubscription =
    require('../validators/subscriptionValidator');

router.post(
    '/',
    validateSubscription,
    subscriptionController.createSubscription
);

module.exports = router;