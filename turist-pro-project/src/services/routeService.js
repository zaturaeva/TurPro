
const db = require('../config/db');

async function getAllRoutes(filters = {}) {
    let sql = `
        SELECT
            routes.*,
            regions.name AS region_name
        FROM routes
        JOIN regions ON routes.region_id = regions.id
        WHERE 1 = 1
    `;

    const params = [];

    if (filters.regionId) {
        sql += ' AND routes.region_id = ?';
        params.push(filters.regionId);
    }

    if (filters.difficulty) {
        sql += ' AND routes.difficulty = ?';
        params.push(filters.difficulty);
    }

    if (filters.minPrice !== undefined && filters.minPrice !== '') {
        sql += ' AND routes.price_per_person >= ?';
        params.push(filters.minPrice);
    }

    if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
        sql += ' AND routes.price_per_person <= ?';
        params.push(filters.maxPrice);
    }

    if (filters.durationDays) {
        sql += ' AND routes.duration_days = ?';
        params.push(filters.durationDays);
    }

    if (filters.search) {
        sql += ' AND routes.title LIKE ?';
        params.push(`%${filters.search}%`);
    }

    sql += ' ORDER BY routes.id DESC';

    const [routes] = await db.query(sql, params);

    return routes;
}

async function getRouteById(id) {
    const [routes] = await db.query(
        `SELECT
            routes.*,
            regions.name AS region_name
         FROM routes
         JOIN regions ON routes.region_id = regions.id
         WHERE routes.id = ?`,
        [id]
    );

    return routes[0] || null;
}

async function getRouteZones(routeId) {
    const [zones] = await db.query(
        `SELECT *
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
