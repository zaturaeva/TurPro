const {
    isPositiveInteger,
    isValidDate,
    validationError
} = require('./commonValidators');

function validateBooking(req, res, next) {
    const {
        routeId, dateFrom, dateTo, participantsCount, email,
        zoneIds = [], services = [], comment = ''
    } = req.body;

    if (typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return validationError(res, 'Укажите корректную электронную почту');
    }
    if (!isPositiveInteger(routeId)) {
        return validationError(res, 'Некорректный идентификатор маршрута');
    }

    if (!isValidDate(dateFrom) || !isValidDate(dateTo)) {
        return validationError(res, 'Укажите корректные даты поездки');
    }

    const today = new Date();
    const localToday = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, '0'),
        String(today.getDate()).padStart(2, '0')
    ].join('-');

    if (dateFrom < localToday) {
        return validationError(res, 'Дата начала поездки не может быть в прошлом');
    }
    if (dateTo < dateFrom) {
        return validationError(res, 'Дата окончания раньше даты начала');
    }
    if (!isPositiveInteger(participantsCount) || Number(participantsCount) > 100) {
        return validationError(res, 'Количество участников должно быть от 1 до 100');
    }
    if (typeof comment !== 'string' || comment.length > 1000) {
        return validationError(res, 'Комментарий не должен превышать 1000 символов');
    }
    if (!Array.isArray(zoneIds) || zoneIds.length > 50 ||
        zoneIds.some(id => !isPositiveInteger(id))) {
        return validationError(res, 'Список зон должен содержать не более 50 корректных идентификаторов');
    }
    if (new Set(zoneIds.map(Number)).size !== zoneIds.length) {
        return validationError(res, 'Список зон содержит повторяющиеся значения');
    }
    if (!Array.isArray(services) || services.length > 20) {
        return validationError(res, 'Список услуг должен содержать не более 20 позиций');
    }
    for (const service of services) {
        if (!service || !isPositiveInteger(service.id) ||
            !isPositiveInteger(service.quantity) || Number(service.quantity) > 100) {
            return validationError(res, 'Некорректные данные дополнительной услуги');
        }
    }
    if (new Set(services.map(item => Number(item.id))).size !== services.length) {
        return validationError(res, 'Услуги не должны повторяться');
    }

    next();
}

module.exports = validateBooking;
