const db = require('../config/db');
const asyncHandler = require('../middleware/asyncHandler');

const getRegions = asyncHandler(async (req, res) => {
    const [regions] = await db.query(
        'SELECT id, name FROM regions ORDER BY name'
    );

    res.status(200).json({
        success: true,
        data: regions
    });
});

module.exports = { getRegions };