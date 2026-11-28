function errorHandler(err, req, res, next) {
    const statusCode = err.statusCode || 500;

    if (statusCode >= 500) {
        console.error(err);
    }

    res.status(statusCode).json({
        success: false,
        error: {
            code: err.code || 'INTERNAL_SERVER_ERROR',
            message: statusCode === 500
                ? 'Внутренняя ошибка сервера'
                : err.message
        }
    });
}

module.exports = errorHandler;