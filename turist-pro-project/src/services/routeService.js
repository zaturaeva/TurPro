
const db = require('../config/db');

const ROUTE_FIELDS = `
    routes.id,
    routes.region_id,
    routes.title,
    routes.difficulty,
    routes.duration_days,
    routes.price_per_person,
    routes.cover_image,
    regions.name AS region_name
`;

async function getAllRoutes(filters = {}) {
    const conditions = [];
    const params = [];

    if (filters.regionId) {
        conditions.push('routes.region_id = ?');
        params.push(filters.regionId);
    }

    if (filters.difficulty) {
        conditions.push('routes.difficulty = ?');
        params.push(filters.difficulty);
    }

    if (filters.minPrice !== undefined && filters.minPrice !== '') {
        conditions.push('routes.price_per_person >= ?');
        params.push(filters.minPrice);
    }

    if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
        conditions.push('routes.price_per_person <= ?');
        params.push(filters.maxPrice);
    }

    if (filters.durationDays) {
        conditions.push('routes.duration_days = ?');
        params.push(filters.durationDays);
    }

    if (filters.search) {
        conditions.push('routes.title LIKE ?');
        params.push(`%${filters.search}%`);
    }

    const where = conditions.length
        ? `WHERE ${conditions.join(' AND ')}`
        : '';

    const [routes] = await db.execute(
        `SELECT ${ROUTE_FIELDS}
         FROM routes
         INNER JOIN regions ON routes.region_id = regions.id
         ${where}
         ORDER BY routes.id DESC`,
        params
    );

    return routes;
}

async function getRouteById(id) {
    const [routes] = await db.execute(
        `SELECT ${ROUTE_FIELDS}
         FROM routes
         INNER JOIN regions ON routes.region_id = regions.id
         WHERE routes.id = ?`,
        [id]
    );

    return routes[0] || null;
}

async function getRouteZones(routeId) {
    const [zones] = await db.execute(
        `SELECT id, route_id, name, description, photo, visit_hours
         FROM zones
         WHERE route_id = ?
         ORDER BY id`,
        [routeId]
    );

    return zones;
}

module.exports = {
    getAllRoutes,
    getRouteById,
    getRouteZones
};
