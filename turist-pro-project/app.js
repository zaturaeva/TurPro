var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');

var indexRouter = require('./routes/index');
var usersRouter = require('./routes/users');

var app = express();

// Обработка JSON-запросов
app.use(express.json());

// Обработка данных из HTML-форм
app.use(express.urlencoded({ extended: true }));

// Подключение статических файлов
app.use(express.static(path.join(__dirname, '../public')));

// Главная страница
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Проверка работоспособности сервера
app.get('/api/health', (req, res) => {
    res.status(200).json({
        status: 'success',
        message: 'Turist-pro server is running'
    });
});

// Обработка несуществующих маршрутов
app.use((req, res) => {
    res.status(404).json({
        error: {
            code: 'NOT_FOUND',
            message: 'Requested resource not found'
        }
    });
});

module.exports = app;