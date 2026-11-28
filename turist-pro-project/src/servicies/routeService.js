const pool = require('../config/db');

async function getAllRoutes() {
    const [rows] = await pool.query(`
        SELECT
            routes.id,
            routes.title,
            routes.difficulty,
            routes.duration_days,
            routes.price_per_person,
            routes.cover_image,
            regions.name AS region_name
        FROM routes
        JOIN regions ON routes.region_id = regions.id
        ORDER BY routes.id
    `);

    return rows;
}

async function getRouteById(id) {
    const [rows] = await pool.execute(
        `SELECT * FROM routes WHERE id = ?`,
        [id]
    );

    return rows[0] || null;
}

module.exports = {
    getAllRoutes,
    getRouteById
};