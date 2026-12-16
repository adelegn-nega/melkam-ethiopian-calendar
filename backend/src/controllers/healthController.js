const pool = require('../config/database');

async function getHealth(req, res, next) {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (error) {
    error.status = 503;
    error.message = 'Database connection unavailable';
    next(error);
  }
}

module.exports = { getHealth };
