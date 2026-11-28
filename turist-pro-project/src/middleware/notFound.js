function notFound(req, res, next) {
    const error = new Error('Запрашиваемый адрес не найден');

    error.statusCode = 404;
    error.code = 'NOT_FOUND';

    next(error);
}

module.exports = notFound;