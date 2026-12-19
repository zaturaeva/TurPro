const pool = require('../config/db');
const crypto = require('crypto');

function generateBookingCode() {
    return `TP-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

async function createBooking(data) {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const [routes] = await connection.execute(
            `SELECT id, region_id, price_per_person FROM routes WHERE id = ?`,
            [data.routeId]
        );
        if (!routes.length) {
            const error = new Error('Маршрут не найден');
            error.statusCode = 404;
            error.code = 'ROUTE_NOT_FOUND';
            throw error;
        }
        const route = routes[0];

        const zoneIds = [...new Set((data.zoneIds || []).map(Number))];
        if (zoneIds.length) {
            const marks = zoneIds.map(() => '?').join(',');
            const [zones] = await connection.execute(
                `SELECT id FROM zones WHERE route_id = ? AND id IN (${marks})`,
                [data.routeId, ...zoneIds]
            );
            if (zones.length !== zoneIds.length) {
                const error = new Error('Одна или несколько зон не принадлежат выбранному маршруту');
                error.statusCode = 400;
                error.code = 'INVALID_ZONES';
                throw error;
            }
        }

        const selectedServices = data.services || [];
        const serviceIds = selectedServices.map(item => Number(item.id));
        if (new Set(serviceIds).size !== serviceIds.length) {
            const error = new Error('Услуги не должны повторяться');
            error.statusCode = 400;
            error.code = 'DUPLICATE_SERVICES';
            throw error;
        }

        let servicesTotal = 0;
        const serviceRecords = [];
        if (serviceIds.length) {
            const marks = serviceIds.map(() => '?').join(',');
            const [dbServices] = await connection.execute(
                `SELECT id, price, price_mode FROM services WHERE id IN (${marks})`,
                serviceIds
            );
            if (dbServices.length !== serviceIds.length) {
                const error = new Error('Одна или несколько услуг не найдены');
                error.statusCode = 400;
                error.code = 'INVALID_SERVICES';
                throw error;
            }

            for (const service of dbServices) {
                const selected = selectedServices.find(item => Number(item.id) === Number(service.id));
                const quantity = Number(selected.quantity);
                const multiplier = service.price_mode === 'per_person'
                    ? Number(data.participantsCount) * quantity
                    : quantity;
                servicesTotal += Number(service.price) * multiplier;
                serviceRecords.push({ id: service.id, quantity });
            }
        }

        const routeTotal = Number(route.price_per_person) * Number(data.participantsCount);
        const totalPrice = Number((routeTotal + servicesTotal).toFixed(2));
        const code = generateBookingCode();

        const [bookingResult] = await connection.execute(
            `INSERT INTO bookings (
                code, route_id, region_id, date_from, date_to,
                participants_count, participants_level, comment, email, total_price
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                code, data.routeId, route.region_id, data.dateFrom, data.dateTo,
                data.participantsCount, data.participantsLevel || null,
                data.comment || null, data.email.trim().toLowerCase(), totalPrice
            ]
        );

        const bookingId = bookingResult.insertId;
        // Один INSERT на набор связей вместо отдельного round-trip для каждой строки.
        if (zoneIds.length) {
            const values = zoneIds.map(() => '(?, ?)').join(', ');
            const params = zoneIds.flatMap(zoneId => [bookingId, zoneId]);
            await connection.execute(
                `INSERT INTO booking_zones (booking_id, zone_id) VALUES ${values}`,
                params
            );
        }

        if (serviceRecords.length) {
            const values = serviceRecords.map(() => '(?, ?, ?)').join(', ');
            const params = serviceRecords.flatMap(service => [
                bookingId, service.id, service.quantity
            ]);
            await connection.execute(
                `INSERT INTO booking_services (booking_id, service_id, quantity) VALUES ${values}`,
                params
            );
        }

        await connection.commit();
        return { id: bookingId, code, totalPrice };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}


async function findBooking(code, email) {
    const [rows] = await pool.execute(
        `SELECT b.id, b.code, b.date_from, b.date_to, b.participants_count,
                b.total_price, b.created_at, r.title AS route_title, rg.name AS region_name
         FROM bookings b
         JOIN routes r ON b.route_id = r.id
         JOIN regions rg ON b.region_id = rg.id
         WHERE b.code = ? AND b.email = ?`,
        [code, String(email || '').trim().toLowerCase()]
    );
    return rows[0] || null;
}

async function findBookingsByEmail(email, options = {}) {
    const limit = Math.min(100, Math.max(1, Number(options.limit) || 50));
    const offset = Math.max(0, Number(options.offset) || 0);
    const [rows] = await pool.execute(
        `SELECT b.id, b.code, b.date_from, b.date_to, b.participants_count,
                b.total_price, b.created_at, r.title AS route_title,
                rg.name AS region_name,
                GROUP_CONCAT(DISTINCT z.name ORDER BY z.name SEPARATOR ', ') AS zones
         FROM bookings b
         JOIN routes r ON b.route_id = r.id
         JOIN regions rg ON b.region_id = rg.id
         LEFT JOIN booking_zones bz ON bz.booking_id = b.id
         LEFT JOIN zones z ON z.id = bz.zone_id
         WHERE b.email = ?
         GROUP BY b.id, b.code, b.date_from, b.date_to, b.participants_count,
                  b.total_price, b.created_at, r.title, rg.name
         ORDER BY b.created_at DESC, b.id DESC
         LIMIT ? OFFSET ?`,
        [String(email).trim().toLowerCase(), limit, offset]
    );
    return rows;
}

module.exports = { createBooking, findBooking, findBookingsByEmail };

