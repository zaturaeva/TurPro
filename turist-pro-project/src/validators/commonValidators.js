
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
    validationError
};
