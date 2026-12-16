const {
  MONTHS_AM,
  MONTHS_EN,
  calculateBahireHasab,
  getEthMonthLength,
  getHolidaysForYear,
  toGeezNumber,
  toEthiopian,
  toGregorian,
  validateEthDate,
} = require('../utils/ethiopianCalendar');
const customHolidayModel = require('../models/customHolidayModel');

function toCustomHoliday(customHoliday, ethYear) {
  try {
    const gregorian = toGregorian(ethYear, customHoliday.eth_month, customHoliday.eth_day);
    return {
      id: customHoliday.id,
      nameAm: customHoliday.name_am,
      nameEn: customHoliday.name_en,
      ethYear,
      ethMonth: customHoliday.eth_month,
      ethDay: customHoliday.eth_day,
      geezDay: toGeezNumber(customHoliday.eth_day),
      gregorianDate: gregorian.date,
      type: 'custom',
      isPublicHoliday: customHoliday.is_public_holiday,
    };
  } catch (error) {
    if (error instanceof RangeError) return null;
    throw error;
  }
}

function getToday(req, res, next) {
  try {
    const now = new Date();
    const gregorian = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const ethiopian = toEthiopian(now.getFullYear(), now.getMonth() + 1, now.getDate());
    res.json({
      gregorian: { date: gregorian, year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() },
      ethiopian: {
        ...ethiopian,
        yearGeez: toGeezNumber(ethiopian.year),
        dayGeez: toGeezNumber(ethiopian.day),
        formattedAm: `${ethiopian.monthNameAm} ${toGeezNumber(ethiopian.day)} ${ethiopian.year} ዓ.ም`,
      },
    });
  } catch (error) {
    next(error);
  }
}

function convertDate(req, res, next) {
  try {
    if (req.query.type === 'toEth') {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(req.query.date || '');
      if (!match) return res.status(400).json({ error: 'date must use YYYY-MM-DD format' });
      const [year, month, day] = match.slice(1).map(Number);
      const ethiopian = toEthiopian(year, month, day);
      return res.json({ gregorian: req.query.date, ethiopian });
    }
    if (req.query.type === 'toGreg') {
      const { year, month, day } = req.query;
      if (!validateEthDate(year, month, day)) {
        return res.status(400).json({ error: 'A valid Ethiopian year, month, and day are required' });
      }
      return res.json({ ethiopian: { year: Number(year), month: Number(month), day: Number(day) }, gregorian: toGregorian(year, month, day) });
    }
    return res.status(400).json({ error: 'type must be toEth or toGreg' });
  } catch (error) {
    if (error instanceof RangeError) return res.status(400).json({ error: error.message });
    next(error);
  }
}

async function getMonth(req, res, next) {
  try {
    const year = Number(req.params.ethYear);
    const month = Number(req.params.ethMonth);
    if (!Number.isInteger(year) || year < 1 || !Number.isInteger(month) || month < 1 || month > 13) {
      return res.status(400).json({ error: 'Invalid Ethiopian year or month' });
    }
    const customHolidays = req.user
      ? await customHolidayModel.listByMonth(month, req.user.id)
      : [];
    const holidays = [
      ...getHolidaysForYear(year).filter((holiday) => holiday.ethMonth === month),
      ...customHolidays.map((holiday) => toCustomHoliday(holiday, year)).filter(Boolean),
    ];
    const holidayByDay = new Map();
    holidays.forEach((holiday) => {
      const list = holidayByDay.get(holiday.ethDay) || [];
      list.push(holiday);
      holidayByDay.set(holiday.ethDay, list);
    });
    const days = Array.from({ length: getEthMonthLength(year, month) }, (_, index) => {
      const day = index + 1;
      const gregorian = toGregorian(year, month, day);
      return {
        day,
        geezDay: toGeezNumber(day),
        gregorianDate: gregorian.date,
        gregorianDay: gregorian.day,
        holidays: holidayByDay.get(day) || [],
      };
    });
    res.json({
      ethYear: year,
      ethMonth: month,
      monthNameAm: MONTHS_AM[month - 1],
      monthNameEn: MONTHS_EN[month - 1],
      days,
    });
  } catch (error) {
    next(error);
  }
}

async function getHolidays(req, res, next) {
  try {
    const year = Number(req.params.ethYear);
    if (!Number.isInteger(year) || year < 1) return res.status(400).json({ error: 'Invalid Ethiopian year' });
    const customHolidays = req.user
      ? await customHolidayModel.list(req.user.id)
      : [];
    const holidays = [
      ...getHolidaysForYear(year),
      ...customHolidays.map((holiday) => toCustomHoliday(holiday, year)).filter(Boolean),
    ].sort((a, b) => a.gregorianDate.localeCompare(b.gregorianDate));
    res.json({ ethYear: year, holidays });
  } catch (error) {
    next(error);
  }
}

async function getBahireHasab(req, res, next) {
  try {
    const year = Number(req.params.ethYear);
    if (!Number.isInteger(year) || year < 1) return res.status(400).json({ error: 'Invalid Ethiopian year' });
    const bahire = calculateBahireHasab(year);
    res.json({ bahire });
  } catch (error) {
    next(error);
  }
}

module.exports = { convertDate, getBahireHasab, getHolidays, getMonth, getToday };
