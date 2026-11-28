const pool = require('../config/db');
const crypto = require('crypto');

function generateBookingCode() {
    const randomPart = crypto.randomBytes(4).toString('hex').toUpperCase();

    return `TP-${Date.now()}-${randomPart}`;
}

async function createBooking(data) {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        // Получаем маршрут и его регион
        const [routes] = await connection.execute(
            `SELECT id, region_id, price_per_person
             FROM routes
             WHERE id = ?`,
            [data.routeId]
        );

        if (routes.length === 0) {
            const error = new Error('Маршрут не найден');
            error.statusCode = 404;
            error.code = 'ROUTE_NOT_FOUND';
            throw error;
        }

        const route = routes[0];

        // Проверяем выбранные зоны
        const zoneIds = [...new Set(data.zoneIds || [])];

        if (zoneIds.length > 0) {
            const placeholders = zoneIds.map(() => '?').join(',');

            const [zones] = await connection.execute(
                `SELECT id
                 FROM zones
                 WHERE route_id = ?
                 AND id IN (${placeholders})`,
                [data.routeId, ...zoneIds]
            );

            if (zones.length !== zoneIds.length) {
                const error = new Error(
                    'Одна или несколько зон не принадлежат выбранному маршруту'
                );
                error.statusCode = 400;
                error.code = 'INVALID_ZONES';
                throw error;
            }
        }

        // Проверяем выбранные услуги и получаем их цены
        const selectedServices = data.services || [];
        const serviceIds = selectedServices.map(item => item.id);

        if (new Set(serviceIds).size !== serviceIds.length) {
            const error = new Error('Услуги не должны повторяться');
            error.statusCode = 400;
            error.code = 'DUPLICATE_SERVICES';
            throw error;
        }

        let servicesTotal = 0;
        const serviceRecords = [];

        if (serviceIds.length > 0) {
            const placeholders = serviceIds.map(() => '?').join(',');

            const [services] = await connection.execute(
                `SELECT id, price, price_mode
                 FROM services
                 WHERE id IN (${placeholders})`,
                serviceIds
            );

            if (services.length !== serviceIds.length) {
                const error = new Error('Одна или несколько услуг не найдены');
                error.statusCode = 400;
                error.code = 'INVALID_SERVICES';
                throw error;
            }

            for (const service of services) {
                const selected = selectedServices.find(
                    item => item.id === service.id
                );

                const quantity = selected.quantity;

                const multiplier = service.price_mode === 'per_person'
                    ? data.participantsCount
                    : quantity;

                servicesTotal += Number(service.price) * multiplier;

                serviceRecords.push({
                    id: service.id,
                    quantity
                });
            }
        }

        // Рассчитываем стоимость маршрута и услуг
        const routeTotal =
            Number(route.price_per_person) * data.participantsCount;

        const totalPrice = routeTotal + servicesTotal;

        // Генерируем уникальный номер заказа
        const code = generateBookingCode();

        // Создаём основную запись бронирования
        const [bookingResult] = await connection.execute(
            `INSERT INTO bookings (
                code,
                route_id,
                region_id,
                date_from,
                date_to,
                participants_count,
                participants_level,
                comment,
                email,
                total_price
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                code,
                data.routeId,
                route.region_id,
                data.dateFrom,
                data.dateTo,
                data.participantsCount,
                data.participantsLevel || null,
                data.comment || null,
                data.email,
                totalPrice
            ]
        );

        const bookingId = bookingResult.insertId;

        // Сохраняем выбранные зоны
        for (const zoneId of zoneIds) {
            await connection.execute(
                `INSERT INTO booking_zones (booking_id, zone_id)
                 VALUES (?, ?)`,
                [bookingId, zoneId]
            );
        }

        // Сохраняем выбранные услуги
        for (const service of serviceRecords) {
            await connection.execute(
                `INSERT INTO booking_services
                 (booking_id, service_id, quantity)
                 VALUES (?, ?, ?)`,
                [bookingId, service.id, service.quantity]
            );
        }

        await connection.commit();

        return {
            id: bookingId,
            code,
            totalPrice
        };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

async function findBooking(code, email) {
    const [rows] = await pool.execute(
        `SELECT
            bookings.id,
            bookings.code,
            bookings.date_from,
            bookings.date_to,
            bookings.participants_count,
            bookings.total_price,
            bookings.created_at,
            routes.title AS route_title,
            regions.name AS region_name
         FROM bookings
         JOIN routes ON bookings.route_id = routes.id
         JOIN regions ON bookings.region_id = regions.id
         WHERE bookings.code = ?
         AND LOWER(bookings.email) = LOWER(?)`,
        [code, email]
    );

    return rows[0] || null;
}

module.exports = {
    createBooking,
    findBooking
};