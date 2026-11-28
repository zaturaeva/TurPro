const pool = require('../config/db');
const asyncHandler = require('../middleware/asyncHandler');

// Получение списка акций
const getPromos = asyncHandler(async (req, res) => {
    const [promos] = await pool.query(`
        SELECT
            id,
            title,
            short_description,
            full_description,
            image,
            valid_until,
            discount_percent
        FROM promos
        WHERE valid_until IS NULL OR valid_until >= CURDATE()
        ORDER BY id DESC
    `);

    res.status(200).json({
        success: true,
        count: promos.length,
        data: promos
    });
});

// Получение дополнительных услуг
const getServices = asyncHandler(async (req, res) => {
    const [services] = await pool.query(`
        SELECT
            id,
            title,
            price,
            price_mode
        FROM services
        ORDER BY title
    `);

    res.status(200).json({
        success: true,
        count: services.length,
        data: services
    });
});

// Получение отзывов
const getReviews = asyncHandler(async (req, res) => {
    const [reviews] = await pool.query(`
        SELECT
            id,
            author,
            text,
            rating
        FROM reviews
        ORDER BY id DESC
    `);

    res.status(200).json({
        success: true,
        count: reviews.length,
        data: reviews
    });
});

module.exports = {
    getPromos,
    getServices,
    getReviews
};