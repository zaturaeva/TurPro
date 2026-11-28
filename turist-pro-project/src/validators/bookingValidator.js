const {
    isValidEmail,
    isPositiveInteger,
    isValidDate,
    validationError
} = require('./commonValidators');

function validateBooking(req, res, next) {
    const {
        routeId,
        dateFrom,
        dateTo,
        participantsCount,
        email,
        zoneIds,
        services
    } = req.body;

    if (!isPositiveInteger(routeId)) {
        return validationError(res, 'Некорректный идентификатор маршрута');
    }

    if (!isValidDate(dateFrom) || !isValidDate(dateTo)) {
        return validationError(res, 'Укажите корректные даты поездки');
    }

    const today = new Date().toISOString().slice(0, 10);

    if (dateFrom < today) {
        return validationError(res, 'Дата начала поездки не может быть в прошлом');
    }

    if (dateTo < dateFrom) {
        return validationError(res, 'Дата окончания раньше даты начала');
    }

    if (!isPositiveInteger(participantsCount)
        || Number(participantsCount) > 100) {
        return validationError(res, 'Количество участников должно быть от 1 до 100');
    }

    if (!isValidEmail(email)) {
        return validationError(res, 'Укажите корректный email');
    }

    if (zoneIds !== undefined) {
        if (!Array.isArray(zoneIds)
            || zoneIds.some(id => !isPositiveInteger(id))) {
            return validationError(res, 'Некорректный список зон');
        }
    }

    if (services !== undefined) {
        if (!Array.isArray(services)) {
            return validationError(res, 'Некорректный список услуг');
        }

        for (const service of services) {
            if (!service
                || !isPositiveInteger(service.id)
                || !isPositiveInteger(service.quantity)) {
                return validationError(res, 'Некорректные данные дополнительной услуги');
            }
        }
    }

    next();
}

module.exports = validateBooking;