const customHolidayModel = require('../models/customHolidayModel');

const NAME_MAX_LENGTH = 150;

function sendValidationError(res, message) {
  return res.status(400).json({ error: message });
}

function validId(value) {
  return /^\d+$/.test(value) && Number(value) > 0;
}

function validName(value, field) {
  return typeof value === 'string' &&
    value.trim().length > 0 &&
    value.trim().length <= NAME_MAX_LENGTH
    ? null
    : `${field} must be a non-empty string of at most ${NAME_MAX_LENGTH} characters`;
}

function validInteger(value, min, max, field) {
  if (typeof value === 'boolean' || value === null || value === '' ||
      (typeof value !== 'number' && typeof value !== 'string') ||
      (typeof value === 'string' && !/^\d+$/.test(value))) {
    return `${field} must be an integer between ${min} and ${max}`;
  }
  const number = Number(value);
  return Number.isInteger(number) && number >= min && number <= max
    ? null
    : `${field} must be an integer between ${min} and ${max}`;
}

function validateBody(body, requireAll) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'A JSON object is required';
  }
  if (Object.prototype.hasOwnProperty.call(body, 'user_id')) {
    return 'user_id is managed by the server';
  }
  if (requireAll || body.name_am !== undefined) {
    const error = validName(body.name_am, 'name_am');
    if (error) return error;
  }
  if (requireAll || body.name_en !== undefined) {
    const error = validName(body.name_en, 'name_en');
    if (error) return error;
  }
  if (requireAll || body.eth_month !== undefined) {
    const error = validInteger(body.eth_month, 1, 13, 'eth_month');
    if (error) return error;
  }
  if (requireAll || body.eth_day !== undefined) {
    const error = validInteger(body.eth_day, 1, 30, 'eth_day');
    if (error) return error;
  }
  if (body.is_public_holiday !== undefined && typeof body.is_public_holiday !== 'boolean') {
    return 'is_public_holiday must be a boolean';
  }
  return null;
}

function validRecurringDate(month, day) {
  return month !== 13 || day <= 6;
}

function parsePublicFilter(value) {
  if (value === undefined) return { value: undefined };
  if (value === 'true') return { value: true };
  if (value === 'false') return { value: false };
  return { error: 'is_public_holiday must be true or false' };
}

async function listCustomHolidays(req, res, next) {
  try {
    const filter = parsePublicFilter(req.query.is_public_holiday);
    if (filter.error) return sendValidationError(res, filter.error);
    const holidays = await customHolidayModel.list(req.user.id, filter.value);
    res.json({ custom_holidays: holidays });
  } catch (error) {
    next(error);
  }
}

async function getCustomHoliday(req, res, next) {
  try {
    if (!validId(req.params.id)) return sendValidationError(res, 'Custom holiday id must be a positive integer');
    const holiday = await customHolidayModel.findById(Number(req.params.id), req.user.id);
    if (!holiday) return res.status(404).json({ error: 'Custom holiday not found' });
    res.json({ custom_holiday: holiday });
  } catch (error) {
    next(error);
  }
}

async function createCustomHoliday(req, res, next) {
  try {
    const errorMessage = validateBody(req.body, true);
    if (errorMessage) return sendValidationError(res, errorMessage);
    if (!validRecurringDate(Number(req.body.eth_month), Number(req.body.eth_day))) {
      return sendValidationError(res, 'eth_day must be between 1 and 6 for Pagume');
    }
    const holiday = await customHolidayModel.create({
      name_am: req.body.name_am,
      name_en: req.body.name_en,
      eth_month: Number(req.body.eth_month),
      eth_day: Number(req.body.eth_day),
      is_public_holiday: req.body.is_public_holiday ?? false,
    }, req.user.id);
    res.status(201).json({ custom_holiday: holiday });
  } catch (error) {
    next(error);
  }
}

async function updateCustomHoliday(req, res, next) {
  try {
    if (!validId(req.params.id)) return sendValidationError(res, 'Custom holiday id must be a positive integer');
    const errorMessage = validateBody(req.body, false);
    if (errorMessage) return sendValidationError(res, errorMessage);
    const fields = ['name_am', 'name_en', 'eth_month', 'eth_day', 'is_public_holiday'];
    if (!fields.some((field) => req.body[field] !== undefined)) {
      return sendValidationError(res, 'At least one custom holiday field is required');
    }
    if (req.body.eth_month !== undefined || req.body.eth_day !== undefined) {
      const existing = await customHolidayModel.findById(Number(req.params.id), req.user.id);
      if (!existing) return res.status(404).json({ error: 'Custom holiday not found' });
      const month = Number(req.body.eth_month ?? existing.eth_month);
      const day = Number(req.body.eth_day ?? existing.eth_day);
      if (!validRecurringDate(month, day)) {
        return sendValidationError(res, 'eth_day must be between 1 and 6 for Pagume');
      }
    }
    const data = {};
    fields.forEach((field) => {
      if (req.body[field] !== undefined) {
        data[field] = ['eth_month', 'eth_day'].includes(field) ? Number(req.body[field]) : req.body[field];
      }
    });
    const holiday = await customHolidayModel.update(Number(req.params.id), req.user.id, data);
    if (!holiday) return res.status(404).json({ error: 'Custom holiday not found' });
    res.json({ custom_holiday: holiday });
  } catch (error) {
    next(error);
  }
}

async function deleteCustomHoliday(req, res, next) {
  try {
    if (!validId(req.params.id)) return sendValidationError(res, 'Custom holiday id must be a positive integer');
    const deleted = await customHolidayModel.remove(Number(req.params.id), req.user.id);
    if (!deleted) return res.status(404).json({ error: 'Custom holiday not found' });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createCustomHoliday,
  deleteCustomHoliday,
  getCustomHoliday,
  listCustomHolidays,
  updateCustomHoliday,
};
