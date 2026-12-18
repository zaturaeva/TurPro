require('dotenv').config();

const express = require('express');
const path = require('path');

const apiRoutes = require('./src/routes/index');

const app = express();

app.use(express.json({ limit: '1mb' }));
app.set('trust proxy', 1);
app.use(express.urlencoded({ extended: true }));

// Статические файлы
app.use(express.static(path.join(__dirname, 'public')));

// Главная страница
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Проверка работы сервера
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Turist-pro server is running'
    });
});

// API-маршруты
app.use('/api', apiRoutes);

// Обработка неизвестных маршрутов
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Requested resource not found'
    });
});

// Обработка ошибок
app.use((err, req, res, next) => {
    console.error(err);

    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal server error'
    });
});

module.exports = app;
