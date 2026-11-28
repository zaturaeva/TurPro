function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    return typeof email === 'string'
        && email.length <= 255
        && emailRegex.test(email);
}

function isPositiveInteger(value) {
    return Number.isInteger(Number(value)) && Number(value) > 0;
}

function isValidDate(value) {
    if (typeof value !== 'string') {
        return false;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const date = new Date(`${value}T00:00:00Z`);

    return !Number.isNaN(date.getTime())
        && date.toISOString().slice(0, 10) === value;
}

function validationError(res, message) {
    return res.status(400).json({
        success: false,
        error: {
            code: 'VALIDATION_ERROR',
            message
        }
    });
}

function validateRouteFilters(req, res, next) {
    const {
        regionId,
        minPrice,
        maxPrice,
        durationDays,
        difficulty,
        search
    } = req.query;

    if (regionId !== undefined && !isPositiveInteger(regionId)) {
        return validationError(res, 'Некорректный идентификатор региона');
    }

    if (minPrice !== undefined
        && (!Number.isFinite(Number(minPrice)) || Number(minPrice) < 0)) {
        return validationError(res, 'Некорректная минимальная цена');
    }

    if (maxPrice !== undefined
        && (!Number.isFinite(Number(maxPrice)) || Number(maxPrice) < 0)) {
        return validationError(res, 'Некорректная максимальная цена');
    }

    if (minPrice !== undefined && maxPrice !== undefined
        && Number(minPrice) > Number(maxPrice)) {
        return validationError(res, 'Минимальная цена не может быть больше максимальной');
    }

    if (durationDays !== undefined
        && !isPositiveInteger(durationDays)) {
        return validationError(res, 'Некорректная продолжительность маршрута');
    }

    if (difficulty !== undefined
        && (typeof difficulty !== 'string' || difficulty.length > 50)) {
        return validationError(res, 'Некорректная сложность маршрута');
    }

    if (search !== undefined
        && (typeof search !== 'string' || search.length > 100)) {
        return validationError(res, 'Слишком длинный поисковый запрос');
    }

    next();
}

module.exports = {
    isValidEmail,
    isPositiveInteger,
    isValidDate,
    validationError,
    validateRouteId,
    validateRouteFilters
};