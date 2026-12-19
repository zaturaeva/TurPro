const bookingService = require('../services/bookingService');
const asyncHandler = require('../middleware/asyncHandler');

const createBooking = asyncHandler(async (req, res) => {
    const booking = await bookingService.createBooking(req.body);
    res.status(201).json({
        success: true,
        message: 'Бронирование успешно создано',
        data: booking
    });
});

const findBooking = asyncHandler(async (req, res) => {
    const booking = await bookingService.findBooking(req.query.code, req.query.email);
    if (!booking) {
        const error = new Error('Бронирование не найдено. Проверьте номер и электронную почту.');
        error.statusCode = 404;
        error.code = 'BOOKING_NOT_FOUND';
        throw error;
    }
    res.status(200).json({ success: true, data: booking });
});

const findMyBookings = asyncHandler(async (req, res) => {
    const email = String(req.query.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
        const error = new Error('Укажите корректную электронную почту');
        error.statusCode = 400;
        error.code = 'INVALID_EMAIL';
        throw error;
    }
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 50));
    const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
    const bookings = await bookingService.findBookingsByEmail(email, { limit, offset });
    res.status(200).json({
        success: true,
        count: bookings.length,
        pagination: { limit, offset, hasMore: bookings.length === limit },
        data: bookings
    });
});

module.exports = { createBooking, findBooking, findMyBookings };
