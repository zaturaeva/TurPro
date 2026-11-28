const routeService = require('../services/routeService');
const asyncHandler = require('../middleware/asyncHandler');

const getRoutes = asyncHandler(async (req, res) => {
    const filters = {
        regionId: req.query.regionId,
        difficulty: req.query.difficulty,
        minPrice: req.query.minPrice,
        maxPrice: req.query.maxPrice,
        durationDays: req.query.durationDays,
        search: req.query.search
    };

    const routes = await routeService.getAllRoutes(filters);

    res.status(200).json({
        success: true,
        count: routes.length,
        data: routes
    });
});

const getRouteById = asyncHandler(async (req, res) => {
    const route = await routeService.getRouteById(req.params.id);

    if (!route) {
        const error = new Error('Маршрут не найден');
        error.statusCode = 404;
        error.code = 'ROUTE_NOT_FOUND';
        throw error;
    }

    res.status(200).json({
        success: true,
        data: route
    });
});

const getRouteZones = asyncHandler(async (req, res) => {
    const route = await routeService.getRouteById(req.params.id);

    if (!route) {
        const error = new Error('Маршрут не найден');
        error.statusCode = 404;
        error.code = 'ROUTE_NOT_FOUND';
        throw error;
    }

    const zones = await routeService.getRouteZones(req.params.id);

    res.status(200).json({
        success: true,
        count: zones.length,
        data: zones
    });
});

module.exports = {
    getRoutes,
    getRouteById,
    getRouteZones
};