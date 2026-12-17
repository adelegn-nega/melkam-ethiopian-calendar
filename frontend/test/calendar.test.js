import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBahireHasab,
  getEthMonthLength,
  getHolidaysForYear,
  getMonthCalendarData,
  getTodayCalendarData,
  normalizeGregorianDate,
  toEthiopian,
  toGregorian,
} from '../src/utils/calendar.js';

test('returns Ethiopian month lengths including leap-year Pagume', () => {
  assert.equal(getEthMonthLength(2019, 12), 30);
  assert.equal(getEthMonthLength(2019, 13), 6);
  assert.equal(getEthMonthLength(2020, 13), 5);
});

test('rejects invalid Ethiopian month length inputs', () => {
  assert.equal(getEthMonthLength(0, 13), 0);
  assert.equal(getEthMonthLength(2019, 14), 0);
});

test('converts Ethiopian and Gregorian dates locally', () => {
  const convertedTahsasDate = toGregorian(2019, 4, 7);
  assert.equal(convertedTahsasDate.date, '2026-12-16');
  assert.equal(normalizeGregorianDate(convertedTahsasDate), '2026-12-16');
  assert.equal(normalizeGregorianDate('2026-12-16'), '2026-12-16');
  assert.throws(() => normalizeGregorianDate({ date: '2026-02-30' }), RangeError);
  assert.equal(toGregorian(2019, 4, 29).date, '2027-01-07');
  assert.deepEqual(
    (({ year, month, day }) => ({ year, month, day }))(toEthiopian(2027, 1, 7)),
    { year: 2019, month: 4, day: 29 },
  );
  assert.deepEqual(
    (({ year, month, day }) => ({ year, month, day }))(toEthiopian(99, 12, 31)),
    { year: 92, month: 5, day: 6 },
  );
  assert.throws(() => toGregorian(2020, 13, 6), RangeError);
});

test('generates month, holiday, and Bahire Hasab data locally', () => {
  const month = getMonthCalendarData(2019, 4, [{
    id: 8,
    name_am: 'የአካባቢ በዓል',
    name_en: 'Local holiday',
    eth_month: 4,
    eth_day: 2,
    is_public_holiday: true,
  }]);

  assert.equal(month.days.length, 30);
  assert.equal(month.days[1].holidays[0].nameEn, 'Local holiday');
  assert.equal(month.days[28].holidays[0].nameEn, 'Genna (Ethiopian Christmas)');
  assert.equal(getHolidaysForYear(2019).length, 11);
  assert.equal(calculateBahireHasab(2019).movableHolidays[2].gregorianDate, '2027-05-02');
  assert.equal(calculateBahireHasab(2192).movableHolidays[2].gregorianDate, '2200-04-06');
});

test('derives today data locally from the device date', () => {
  const today = getTodayCalendarData(new Date(2026, 8, 11, 12));
  assert.equal(today.gregorian.date, '2026-09-11');
  assert.equal(today.ethiopian.year, 2019);
  assert.equal(today.ethiopian.month, 1);
  assert.equal(today.ethiopian.day, 1);
});
