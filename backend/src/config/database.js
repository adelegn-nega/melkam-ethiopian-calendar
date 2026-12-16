const path = require('node:path');
const mysql = require('mysql2/promise');

require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const password = process.env.DB_PASSWORD;
if (!password) {
  throw new Error('DB_PASSWORD is missing. Set it in ethiopian-calendar-backend/.env or the process environment.');
}

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password,
  database: process.env.DB_NAME || 'ethiopian_calendar_db',
  charset: 'utf8mb4',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: ['DATE'],
});

module.exports = pool;
