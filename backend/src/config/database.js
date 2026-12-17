const path = require('node:path');
const mysql = require('mysql2/promise');

require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const databaseUrl = process.env.DATABASE_URL;
const password = process.env.DB_PASSWORD;
if (!databaseUrl && !password) {
  throw new Error('Set DATABASE_URL or DB_PASSWORD in the process environment or backend .env file.');
}

const pool = mysql.createPool({
  ...(databaseUrl
    ? { uri: databaseUrl }
    : {
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || 'root',
      password,
      database: process.env.DB_NAME || 'ethiopian_calendar_db',
    }),
  charset: 'utf8mb4',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: ['DATE'],
});

module.exports = pool;
