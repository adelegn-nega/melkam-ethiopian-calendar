const pool = require('../config/database');

function mapCustomHoliday(row) {
  return {
    id: row.id,
    name_am: row.name_am,
    name_en: row.name_en,
    eth_month: row.eth_month,
    eth_day: row.eth_day,
    is_public_holiday: Boolean(row.is_public_holiday),
  };
}

async function list(userId, isPublicHoliday) {
  const conditions = ['user_id = ?'];
  const values = [userId];
  if (isPublicHoliday !== undefined) {
    conditions.push('is_public_holiday = ?');
    values.push(isPublicHoliday ? 1 : 0);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT id, name_am, name_en, eth_month, eth_day, is_public_holiday
       FROM custom_holidays ${where}
      ORDER BY eth_month, eth_day, id`,
    values,
  );
  return rows.map(mapCustomHoliday);
}

async function listByMonth(ethMonth, userId) {
  const [rows] = await pool.query(
    `SELECT id, name_am, name_en, eth_month, eth_day, is_public_holiday
       FROM custom_holidays
      WHERE eth_month = ? AND user_id = ?
      ORDER BY eth_day, id`,
    [ethMonth, userId],
  );
  return rows.map(mapCustomHoliday);
}

async function findById(id, userId) {
  const [rows] = await pool.execute(
    `SELECT id, name_am, name_en, eth_month, eth_day, is_public_holiday
       FROM custom_holidays
      WHERE id = ? AND user_id = ?`,
    [id, userId],
  );
  return rows[0] ? mapCustomHoliday(rows[0]) : null;
}

async function create(data, userId) {
  const [result] = await pool.execute(
    `INSERT INTO custom_holidays
       (user_id, name_am, name_en, eth_month, eth_day, is_public_holiday)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [userId, data.name_am.trim(), data.name_en.trim(), data.eth_month, data.eth_day,
      data.is_public_holiday ? 1 : 0],
  );
  return findById(result.insertId, userId);
}

async function update(id, userId, data) {
  const assignments = [];
  const values = [];
  ['name_am', 'name_en', 'eth_month', 'eth_day', 'is_public_holiday'].forEach((field) => {
    if (data[field] !== undefined) {
      assignments.push(`${field} = ?`);
      values.push(field === 'name_am' || field === 'name_en'
        ? data[field].trim()
        : field === 'is_public_holiday' ? (data[field] ? 1 : 0) : data[field]);
    }
  });
  values.push(id, userId);
  await pool.execute(
    `UPDATE custom_holidays SET ${assignments.join(', ')} WHERE id = ? AND user_id = ?`,
    values,
  );
  return findById(id, userId);
}

async function remove(id, userId) {
  const [result] = await pool.execute(
    'DELETE FROM custom_holidays WHERE id = ? AND user_id = ?',
    [id, userId],
  );
  return Boolean(result.affectedRows);
}

module.exports = { create, findById, list, listByMonth, remove, update };
