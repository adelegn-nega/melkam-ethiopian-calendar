const pool = require('../config/database');
const {
  toGregorian,
  validateEthDate,
  validateGregorianDate,
} = require('../utils/ethiopianCalendar');

const CATEGORIES = new Set(['personal', 'work', 'holiday', 'birthday']);
const REMINDER_OFFSETS = new Set([0, 15, 60, 1440]);
const EVENT_FIELDS = [
  'title',
  'description',
  'event_time',
  'reminder_offset_minutes',
  'reminder_time',
  'category',
];

function sendValidationError(res, message) {
  return res.status(400).json({ error: message });
}

function validId(value) {
  return /^\d+$/.test(value) && Number(value) > 0;
}

function validTime(value) {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(value);
}

function validEventBody(body, requireDate) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'A JSON object is required';
  if (Object.prototype.hasOwnProperty.call(body, 'user_id')) {
    return 'user_id is managed by the server';
  }
  if (requireDate || ['eth_year', 'eth_month', 'eth_day'].some((key) => body[key] !== undefined)) {
    if (!validateEthDate(body.eth_year, body.eth_month, body.eth_day)) {
      return 'A valid Ethiopian year, month, and day are required';
    }
  }
  if (requireDate || body.title !== undefined) {
    if (typeof body.title !== 'string' || !body.title.trim() || body.title.trim().length > 200) {
      return 'title must be a non-empty string of at most 200 characters';
    }
  }
  if (body.description !== undefined && body.description !== null &&
      (typeof body.description !== 'string' || Buffer.byteLength(body.description, 'utf8') > 65535)) {
    return 'description must be a string of at most 65535 UTF-8 bytes or null';
  }
  if (body.category !== undefined && !CATEGORIES.has(body.category)) {
    return 'category must be personal, work, holiday, or birthday';
  }
  if (body.event_time !== undefined && body.event_time !== null && !validTime(body.event_time)) {
    return 'event_time must use HH:MM or HH:MM:SS format';
  }
  if (body.reminder_time !== undefined && body.reminder_time !== null && !validTime(body.reminder_time)) {
    return 'reminder_time must use HH:MM or HH:MM:SS format';
  }
  if (body.reminder_offset_minutes !== undefined && body.reminder_offset_minutes !== null &&
      (!Number.isInteger(body.reminder_offset_minutes) ||
       !REMINDER_OFFSETS.has(body.reminder_offset_minutes))) {
    return 'reminder_offset_minutes must be null, 0, 15, 60, or 1440';
  }
  return null;
}

function validGregorianDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  return validateGregorianDate(year, month, day);
}

async function listEvents(req, res, next) {
  try {
    const conditions = ['user_id = ?'];
    const values = [req.user.id];
    if (req.query.eth_year !== undefined) {
      const year = Number(req.query.eth_year);
      if (!Number.isInteger(year) || year < 1) return sendValidationError(res, 'eth_year must be a positive integer');
      conditions.push('eth_year = ?');
      values.push(year);
    }
    if (req.query.eth_month !== undefined) {
      const month = Number(req.query.eth_month);
      if (!Number.isInteger(month) || month < 1 || month > 13) return sendValidationError(res, 'eth_month must be between 1 and 13');
      conditions.push('eth_month = ?');
      values.push(month);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [events] = await pool.query(`SELECT * FROM events ${where} ORDER BY gregorian_date, id`, values);
    res.json({ events });
  } catch (error) {
    next(error);
  }
}

async function listUpcomingEvents(req, res, next) {
  try {
    if (!validGregorianDateString(req.query.from)) {
      return sendValidationError(res, 'from must be a valid Gregorian date in YYYY-MM-DD format');
    }
    const [events] = await pool.query(
      `SELECT * FROM events
       WHERE user_id = ? AND gregorian_date >= ?
       ORDER BY gregorian_date, event_time IS NULL, event_time, id`,
      [req.user.id, req.query.from],
    );
    res.json({ events });
  } catch (error) {
    next(error);
  }
}

async function createEvent(req, res, next) {
  try {
    const errorMessage = validEventBody(req.body, true);
    if (errorMessage) return sendValidationError(res, errorMessage);
    if (req.body.reminder_offset_minutes != null && !validTime(req.body.event_time)) {
      return sendValidationError(res, 'event_time is required when a reminder is set');
    }
    const { year, month, day, date } = toGregorian(req.body.eth_year, req.body.eth_month, req.body.eth_day);
    const [result] = await pool.execute(
      `INSERT INTO events
        (user_id, title, description, eth_year, eth_month, eth_day, gregorian_date,
         event_time, reminder_offset_minutes, reminder_time, category)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id, req.body.title.trim(), req.body.description || null,
        Number(req.body.eth_year), Number(req.body.eth_month), Number(req.body.eth_day),
        `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        req.body.event_time || null,
        req.body.reminder_offset_minutes === undefined ? null : req.body.reminder_offset_minutes,
        req.body.reminder_time || null,
        req.body.category || 'personal',
      ],
    );
    const [rows] = await pool.execute(
      'SELECT * FROM events WHERE id = ? AND user_id = ?',
      [result.insertId, req.user.id],
    );
    res.status(201).json({ event: rows[0] });
  } catch (error) {
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ error: 'The requested user does not exist' });
    }
    next(error);
  }
}

async function updateEvent(req, res, next) {
  try {
    if (!validId(req.params.id)) return sendValidationError(res, 'Event id must be a positive integer');
    const errorMessage = validEventBody(req.body, false);
    if (errorMessage) return sendValidationError(res, errorMessage);
    const assignments = [];
    const values = [];
    EVENT_FIELDS.forEach((field) => {
      if (req.body[field] !== undefined) {
        assignments.push(`${field} = ?`);
        values.push(field === 'title' ? req.body[field].trim() : req.body[field]);
      }
    });
    const dateFields = ['eth_year', 'eth_month', 'eth_day'];
    if (dateFields.some((field) => req.body[field] !== undefined)) {
      const { year, month, day, date } = toGregorian(req.body.eth_year, req.body.eth_month, req.body.eth_day);
      assignments.push('eth_year = ?', 'eth_month = ?', 'eth_day = ?', 'gregorian_date = ?');
      values.push(Number(req.body.eth_year), Number(req.body.eth_month), Number(req.body.eth_day),
        `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
    }
    if (assignments.length === 0) return sendValidationError(res, 'At least one event field is required');

    const reminderFieldsChanged = ['event_time', 'reminder_offset_minutes']
      .some((field) => Object.prototype.hasOwnProperty.call(req.body, field));
    if (reminderFieldsChanged) {
      const [existingRows] = await pool.execute(
        'SELECT event_time, reminder_offset_minutes FROM events WHERE id = ? AND user_id = ?',
        [Number(req.params.id), req.user.id],
      );
      if (!existingRows[0]) return res.status(404).json({ error: 'Event not found' });

      const eventTime = req.body.event_time === undefined
        ? existingRows[0].event_time
        : req.body.event_time;
      const reminderOffset = req.body.reminder_offset_minutes === undefined
        ? existingRows[0].reminder_offset_minutes
        : req.body.reminder_offset_minutes;
      if (reminderOffset != null && !validTime(eventTime)) {
        return sendValidationError(res, 'event_time is required when a reminder is set');
      }
    }

    values.push(Number(req.params.id));
    values.push(req.user.id);
    await pool.execute(
      `UPDATE events SET ${assignments.join(', ')} WHERE id = ? AND user_id = ?`,
      values,
    );
    const [rows] = await pool.execute(
      'SELECT * FROM events WHERE id = ? AND user_id = ?',
      [Number(req.params.id), req.user.id],
    );
    if (!rows[0]) return res.status(404).json({ error: 'Event not found' });
    res.json({ event: rows[0] });
  } catch (error) {
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ error: 'The requested user does not exist' });
    }
    next(error);
  }
}

async function deleteEvent(req, res, next) {
  try {
    if (!validId(req.params.id)) return sendValidationError(res, 'Event id must be a positive integer');
    const [result] = await pool.execute(
      'DELETE FROM events WHERE id = ? AND user_id = ?',
      [Number(req.params.id), req.user.id],
    );
    if (!result.affectedRows) return res.status(404).json({ error: 'Event not found' });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}

async function getEvent(req, res, next) {
  try {
    if (!validId(req.params.id)) return sendValidationError(res, 'Event id must be a positive integer');
    const [rows] = await pool.execute(
      'SELECT * FROM events WHERE id = ? AND user_id = ?',
      [Number(req.params.id), req.user.id],
    );
    if (!rows[0]) return res.status(404).json({ error: 'Event not found' });
    res.json({ event: rows[0] });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createEvent,
  deleteEvent,
  getEvent,
  listEvents,
  listUpcomingEvents,
  updateEvent,
};
