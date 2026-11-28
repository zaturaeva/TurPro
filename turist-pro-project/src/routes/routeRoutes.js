const express = require('express');

const router = express.Router();

const routeController = require('../controllers/routeController');

router.get('/', routeController.getRoutes);
router.get('/:id/zones', routeController.getRouteZones);
router.get('/:id', routeController.getRouteById);

module.exports = router;