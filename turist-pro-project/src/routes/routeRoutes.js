const express = require('express');

const router = express.Router();

const routeController = require('../controllers/routeController');

const {
    validateRouteId,
    validateRouteFilters
} = require('../validators/commonValidators');

router.get(
    '/',
    validateRouteFilters,
    routeController.getRoutes
);

router.get(
    '/:id/zones',
    validateRouteId,
    routeController.getRouteZones
);

router.get(
    '/:id',
    validateRouteId,
    routeController.getRouteById
);

module.exports = router;