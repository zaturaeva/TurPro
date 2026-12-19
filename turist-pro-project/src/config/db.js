const mysql = require('mysql2/promise');

function readPositiveInteger(name, fallback) {
    const value = Number(process.env[name]);
    return Number.isInteger(value) && value > 0 ? value : fallback;
}

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: readPositiveInteger('DB_PORT', 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: readPositiveInteger('DB_CONNECTION_LIMIT', 10),
    // Ограниченная очередь предотвращает бесконтрольное накопление запросов.
    queueLimit: readPositiveInteger('DB_QUEUE_LIMIT', 100),
    connectTimeout: readPositiveInteger('DB_CONNECT_TIMEOUT', 10000),
    enableKeepAlive: true,
    keepAliveInitialDelay: 0
});

module.exports = pool;
