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
    const { code, email } = req.query;

    const booking = await bookingService.findBooking(code, email);

    if (!booking) {
        const error = new Error(
            'Бронирование с указанными данными не найдено'
        );

        error.statusCode = 404;
        error.code = 'BOOKING_NOT_FOUND';

        throw error;
    }

    res.status(200).json({
        success: true,
        data: booking
    });
});

module.exports = {
    createBooking,
    findBooking
};