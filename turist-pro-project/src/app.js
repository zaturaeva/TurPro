require('dotenv').config();

const express = require('express');
const path = require('path');

const apiRoutes = require('./routes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(express.json({ limit: '1mb' }));
app.disable('x-powered-by');
app.set('trust proxy', process.env.TRUST_PROXY === 'true' ? 1 : false);

// Базовые защитные HTTP-заголовки без изменения клиентского API.
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
});
app.use(express.urlencoded({ extended: true, limit: '100kb', parameterLimit: 100 }));

// Подключение статических файлов сайта
app.use(express.static(path.join(__dirname, '../public')));

// Проверка работы сервера
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Turist-pro server is running'
    });
});

// Все API-запросы
app.use('/api', apiRoutes);

// Обработка неизвестных адресов
app.use(notFound);

// Общая обработка ошибок
app.use(errorHandler);

module.exports = app;