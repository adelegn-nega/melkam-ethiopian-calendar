const pool = require('../config/database');

function mapUser(row) {
  return {
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    password_hash: row.password_hash,
  };
}

async function findByEmail(email) {
  const [rows] = await pool.execute(
    'SELECT id, full_name, email, password_hash FROM users WHERE email = ?',
    [email],
  );
  return rows[0] ? mapUser(rows[0]) : null;
}

async function findById(id) {
  const [rows] = await pool.execute(
    'SELECT id, full_name, email, password_hash FROM users WHERE id = ?',
    [id],
  );
  return rows[0] ? mapUser(rows[0]) : null;
}

async function create(fullName, email, passwordHash) {
  const [result] = await pool.execute(
    'INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)',
    [fullName, email, passwordHash],
  );
  return findById(result.insertId);
}

module.exports = { create, findByEmail, findById };
