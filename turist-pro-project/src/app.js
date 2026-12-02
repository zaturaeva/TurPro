require('dotenv').config();

const express = require('express');
const path = require('path');

const apiRoutes = require('./routes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(express.json({ limit: '1mb' }));
app.set('trust proxy', 1);
app.use(express.urlencoded({ extended: true }));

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