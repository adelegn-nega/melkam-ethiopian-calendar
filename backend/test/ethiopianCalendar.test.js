const test = require('node:test');
const assert = require('node:assert/strict');
const {
  calculateBahireHasab,
  getEthMonthLength,
  getHolidaysForYear,
  toGeezNumber,
  toEthiopian,
  toGregorian,
  validateEthDate,
} = require('../src/utils/ethiopianCalendar');

test('converts Ethiopian and Gregorian dates in both directions', () => {
  const gregorian = toGregorian(2019, 4, 29);
  assert.equal(gregorian.date, '2027-01-07');
  assert.deepEqual(
    (({ year, month, day }) => ({ year, month, day }))(toEthiopian(2027, 1, 7)),
    { year: 2019, month: 4, day: 29 },
  );
});

test('validates Pagume length according to Ethiopian leap years', () => {
  assert.equal(getEthMonthLength(2019, 13), 6);
  assert.equal(getEthMonthLength(2020, 13), 5);
  assert.throws(() => toGregorian(2020, 13, 6), RangeError);
});

test('converts common dates to Ge’ez numerals', () => {
  assert.equal(toGeezNumber(1), '፩');
  assert.equal(toGeezNumber(15), '፲፭');
  assert.equal(toGeezNumber(30), '፴');
});

test('includes fixed and movable holidays with Bahire Hasab values', () => {
  const bahire = calculateBahireHasab(2019);
  assert.equal(bahire.ameteAlem, 7519);
  assert.deepEqual(
    (({ wenber, abektie, metqi, mebajaHamer }) => ({ wenber, abektie, metqi, mebajaHamer }))(bahire),
    { wenber: 14, abektie: 4, metqi: 26, mebajaHamer: 4 },
  );
  assert.equal(bahire.movableHolidays.length, 3);
  assert.equal(getHolidaysForYear(2019).length, 11);
});

test('keeps Bahire Hasab movable holidays in the selected Ethiopian year', () => {
  const bahire = calculateBahireHasab(2019);
  assert.equal(bahire.movableHolidays.every((holiday) => holiday.ethYear === 2019), true);
  assert.equal(bahire.movableHolidays[2].gregorianDate, '2027-05-02');
});

test('converts Orthodox Easter across Julian-to-Gregorian century offsets', () => {
  assert.equal(calculateBahireHasab(1792).movableHolidays[2].gregorianDate, '1800-04-20');
  assert.equal(calculateBahireHasab(2092).movableHolidays[2].gregorianDate, '2100-05-02');
  assert.equal(calculateBahireHasab(2192).movableHolidays[2].gregorianDate, '2200-04-06');
});

test('handles low Gregorian years without JavaScript year coercion', () => {
  assert.deepEqual(
    (({ year, month, day }) => ({ year, month, day }))(toEthiopian(99, 12, 31)),
    { year: 92, month: 5, day: 6 },
  );
  assert.throws(() => toEthiopian(1, 1, 1), RangeError);
});

test('rejects boolean Ethiopian date components', () => {
  assert.equal(validateEthDate(true, true, true), false);
});
