
const { param, query, validationResult } = require('express-validator');

// Проверка результатов валидации
function checkValidation(req, res, next) {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            error: {
                code: 'VALIDATION_ERROR',
                message: 'Некорректные данные запроса',
                details: errors.array()
            }
        });
    }

    next();
}

// Проверка email
function isValidEmail(email) {
    if (typeof email !== 'string') {
        return false;
    }

    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

// Проверка положительного целого числа
function isPositiveInteger(value) {
    return Number.isInteger(Number(value)) && Number(value) > 0;
}

// Проверка существующей даты в формате YYYY-MM-DD
function isValidDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));

    return date.getUTCFullYear() === year
        && date.getUTCMonth() === month - 1
        && date.getUTCDate() === day;
}

// Ответ при ошибке валидации
function validationError(res, message) {
    return res.status(400).json({
        success: false,
        error: {
            code: 'VALIDATION_ERROR',
            message
        }
    });
}

// Проверка ID маршрута
const validateRouteId = [
    param('id')
        .isInt({ min: 1 })
        .withMessage('ID маршрута должен быть положительным числом'),
    checkValidation
];

// Проверка фильтров маршрутов
const validateRouteFilters = [
    query('regionId')
        .optional()
        .isInt({ min: 1 })
        .withMessage('ID региона должен быть положительным числом'),

    query('minPrice')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Минимальная цена должна быть неотрицательным числом'),

    query('maxPrice')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Максимальная цена должна быть неотрицательным числом'),

    query('durationDays')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Продолжительность должна быть положительным числом'),

    query('difficulty')
        .optional()
        .isIn(['Легкий', 'Средний', 'Сложный'])
        .withMessage('Некорректный уровень сложности'),

    query('search')
        .optional()
        .trim()
        .isLength({ max: 100 })
        .withMessage('Поисковый запрос слишком длинный'),

    checkValidation
];

module.exports = {
    validateRouteId,
    validateRouteFilters,
    checkValidation,
    isValidEmail,
    isPositiveInteger,
    isValidDate,
    validationError
};
