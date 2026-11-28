require('dotenv').config();

const express = require('express');
const path = require('path');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Подключение статических файлов
app.use(express.static(path.join(__dirname, '../public')));

// Главная страница
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Проверка сервера
app.get('/api/health', (req, res) => {
    res.status(200).json({
        status: 'success',
        message: 'Turist-pro server is running'
    });
});

// Обработка ошибок 404
app.use((req, res) => {
    res.status(404).json({
        error: {
            code: 'NOT_FOUND',
            message: 'Requested resource not found'
        }
    });
});

module.exports = app;