export const ETHIOPIAN_MONTHS = [
  { am: 'መስከረም', en: 'Meskerem' },
  { am: 'ጥቅምት', en: 'Tikimt' },
  { am: 'ኅዳር', en: 'Hidar' },
  { am: 'ታኅሣሥ', en: 'Tahsas' },
  { am: 'ጥር', en: 'Tir' },
  { am: 'የካቲት', en: 'Yekatit' },
  { am: 'መጋቢት', en: 'Megabit' },
  { am: 'ሚያዝያ', en: 'Miazia' },
  { am: 'ግንቦት', en: 'Ginbot' },
  { am: 'ሰኔ', en: 'Sene' },
  { am: 'ሐምሌ', en: 'Hamle' },
  { am: 'ነሐሴ', en: 'Nehasse' },
  { am: 'ጳጉሜ', en: 'Pagume' },
];

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_MS = 24 * 60 * 60 * 1000;
const ANCHOR_ETH_YEAR = 2019;
const ANCHOR_GREGORIAN = Date.UTC(2026, 8, 11);

export function getEthMonthLength(year, month) {
  if (!Number.isInteger(year) || year < 1 || !Number.isInteger(month) || month < 1 || month > 13) {
    return 0;
  }
  if (month < 13) return 30;
  return year % 4 === 3 ? 6 : 5;
}

function isInteger(value) {
  if (typeof value === 'boolean' || value === null ||
      (typeof value === 'string' && value.trim() === '')) return false;
  if (typeof value === 'number') return Number.isInteger(value);
  return typeof value === 'string' && /^-?\d+$/.test(value.trim()) &&
    Number.isInteger(Number(value));
}

function isGregorianLeapYear(year) {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

export function validateEthDate(year, month, day) {
  if (![year, month, day].every(isInteger)) return false;
  year = Number(year);
  month = Number(month);
  day = Number(day);
  return year >= 1 && month >= 1 && month <= 13 &&
    day >= 1 && day <= getEthMonthLength(year, month);
}

export function validateGregorianDate(year, month, day) {
  if (![year, month, day].every(isInteger)) return false;
  year = Number(year);
  month = Number(month);
  day = Number(day);
  if (year < 1 || month < 1 || month > 12 || day < 1) return false;
  const lengths = [31, isGregorianLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= lengths[month - 1];
}

export function normalizeGregorianDate(value) {
  const date = typeof value === 'string' ? value : value?.date;
  const match = typeof date === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match || !validateGregorianDate(...match.slice(1).map(Number))) {
    throw new RangeError('Invalid Gregorian date result');
  }
  return date;
}

function daysBeforeEthYear(year) {
  return 365 * (year - 1) + Math.floor(year / 4);
}

function formatISODate(date) {
  return `${String(date.getUTCFullYear()).padStart(4, '0')}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

function gregorianTimestamp(year, month, day) {
  const date = new Date(0);
  date.setUTCFullYear(Number(year), Number(month) - 1, Number(day));
  date.setUTCHours(0, 0, 0, 0);
  return date.getTime();
}

function ethYearStartTimestamp(year) {
  const date = toGregorian(year, 1, 1);
  return gregorianTimestamp(date.year, date.month, date.day);
}

export function toGregorian(ethYear, ethMonth, ethDay) {
  const year = Number(ethYear);
  const month = Number(ethMonth);
  const day = Number(ethDay);
  if (!validateEthDate(year, month, day)) throw new RangeError('Invalid Ethiopian date');

  const offset = daysBeforeEthYear(year) - daysBeforeEthYear(ANCHOR_ETH_YEAR) +
    (month - 1) * 30 + day - 1;
  const date = new Date(ANCHOR_GREGORIAN + offset * DAY_MS);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    date: formatISODate(date),
  };
}

export function toEthiopian(gregorianYear, gregorianMonth, gregorianDay) {
  const year = Number(gregorianYear);
  const month = Number(gregorianMonth);
  const day = Number(gregorianDay);
  if (!validateGregorianDate(year, month, day)) throw new RangeError('Invalid Gregorian date');

  const target = gregorianTimestamp(year, month, day);
  const firstEthYear = ethYearStartTimestamp(1);
  if (target < firstEthYear) {
    throw new RangeError('Gregorian date is before the supported Ethiopian calendar range');
  }
  let ethYear = year - 7;
  while (target < ethYearStartTimestamp(ethYear)) ethYear -= 1;
  while (target >= ethYearStartTimestamp(ethYear + 1)) ethYear += 1;

  const start = ethYearStartTimestamp(ethYear);
  const offset = Math.floor((target - start) / DAY_MS);
  const ethMonth = Math.floor(offset / 30) + 1;
  const ethDay = (offset % 30) + 1;
  return {
    year: ethYear,
    month: ethMonth,
    day: ethDay,
    monthNameAm: ETHIOPIAN_MONTHS[ethMonth - 1].am,
    monthNameEn: ETHIOPIAN_MONTHS[ethMonth - 1].en,
    geezDay: toGeezNumber(ethDay),
  };
}

function addGregorianDays(dateString, days) {
  const date = new Date(`${dateString}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return formatISODate(date);
}

function orthodoxEasterGregorian(year) {
  const a = year % 4;
  const b = year % 7;
  const c = year % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const julianMonth = Math.floor((d + e + 114) / 31);
  const julianDay = ((d + e + 114) % 31) + 1;
  const gregorianOffset = Math.floor(year / 100) - Math.floor(year / 400) - 2;
  const easter = new Date(0);
  easter.setUTCFullYear(year, julianMonth - 1, julianDay + gregorianOffset);
  easter.setUTCHours(0, 0, 0, 0);
  return formatISODate(easter);
}

export function calculateBahireHasab(ethYear) {
  const year = Number(ethYear);
  if (!Number.isInteger(year) || year < 1) throw new RangeError('Invalid Ethiopian year');
  const ameteAlem = year + 5500;
  const wenber = ameteAlem % 19;
  const abektie = (wenber * 11) % 30;
  const metqi = (wenber * 19) % 30;
  const mebajaHamer = (ameteAlem + Math.floor(ameteAlem / 4)) % 7;
  const easterDate = orthodoxEasterGregorian(toGregorian(year, 8, 1).year);
  const easterEth = toEthiopian(...easterDate.split('-').map(Number));
  const goodFridayDate = addGregorianDays(easterDate, -2);
  const ninevehDate = addGregorianDays(easterDate, -69);
  const goodFridayEth = toEthiopian(...goodFridayDate.split('-').map(Number));
  const ninevehEth = toEthiopian(...ninevehDate.split('-').map(Number));

  const movableHoliday = (nameAm, nameEn, ethDate, gregorianDate) => ({
    nameAm,
    nameEn,
    ethYear: ethDate.year,
    ethMonth: ethDate.month,
    ethDay: ethDate.day,
    geezDay: ethDate.geezDay,
    gregorianDate,
    type: 'movable',
  });

  return {
    ethYear: year,
    ameteAlem,
    wenber,
    abektie,
    metqi,
    mebajaHamer,
    movableHolidays: [
      movableHoliday('ጾመ ነነዌ', 'Nineveh', ninevehEth, ninevehDate),
      movableHoliday('ስቅለት', 'Good Friday', goodFridayEth, goodFridayDate),
      movableHoliday('ትንሣኤ / ፋሲካ', 'Easter (Fasika)', easterEth, easterDate),
    ],
  };
}

function makeFixedHoliday(nameAm, nameEn, year, month, day) {
  const gregorian = toGregorian(year, month, day);
  return {
    nameAm,
    nameEn,
    ethYear: year,
    ethMonth: month,
    ethDay: day,
    geezDay: toGeezNumber(day),
    gregorianDate: gregorian.date,
    type: 'fixed',
  };
}

export function getHolidaysForYear(ethYear, customHolidays = []) {
  const year = Number(ethYear);
  if (!Number.isInteger(year) || year < 1) throw new RangeError('Invalid Ethiopian year');
  const fixed = [
    ['እንቁጣጣሽ', 'Enkutatash (Ethiopian New Year)', 1, 1],
    ['መስቀል', 'Meskel', 1, 17],
    ['ገና', 'Genna (Ethiopian Christmas)', 4, 29],
    ['ጥምቀት', 'Timket (Epiphany)', 5, 11],
    ['የዓድዋ ድል በዓል', 'Adwa Victory Day', 6, 23],
    ['የሠራተኞች ቀን', 'Labour Day', 8, 23],
    ['የአርበኞች ቀን', 'Patriots’ Day', 8, 27],
    ['ግንቦት 20', 'Ginbot 20', 9, 20],
  ].map(([nameAm, nameEn, month, day]) => makeFixedHoliday(nameAm, nameEn, year, month, day));
  const customs = customHolidays.flatMap((holiday) => {
    try {
      const month = Number(holiday.eth_month);
      const day = Number(holiday.eth_day);
      const gregorian = toGregorian(year, month, day);
      return [{
        id: holiday.id,
        nameAm: holiday.name_am,
        nameEn: holiday.name_en,
        ethYear: year,
        ethMonth: month,
        ethDay: day,
        geezDay: toGeezNumber(day),
        gregorianDate: gregorian.date,
        type: 'custom',
        isPublicHoliday: Boolean(holiday.is_public_holiday),
      }];
    } catch (error) {
      if (error instanceof RangeError) return [];
      throw error;
    }
  });
  return [...fixed, ...calculateBahireHasab(year).movableHolidays, ...customs]
    .sort((a, b) => a.gregorianDate.localeCompare(b.gregorianDate));
}

export function getMonthCalendarData(year, month, customHolidays = []) {
  const holidays = getHolidaysForYear(year, customHolidays)
    .filter((holiday) => holiday.ethMonth === Number(month));
  const holidayByDay = new Map();
  holidays.forEach((holiday) => {
    const list = holidayByDay.get(holiday.ethDay) || [];
    list.push(holiday);
    holidayByDay.set(holiday.ethDay, list);
  });
  const days = Array.from({ length: getEthMonthLength(Number(year), Number(month)) }, (_, index) => {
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
  return {
    ethYear: Number(year),
    ethMonth: Number(month),
    monthNameAm: ETHIOPIAN_MONTHS[Number(month) - 1].am,
    monthNameEn: ETHIOPIAN_MONTHS[Number(month) - 1].en,
    days,
  };
}

export function getTodayCalendarData(date = new Date()) {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const dateString = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const ethiopian = toEthiopian(year, month, day);
  return {
    gregorian: { date: dateString, year, month, day },
    ethiopian: {
      ...ethiopian,
      yearGeez: toGeezNumber(ethiopian.year),
      dayGeez: toGeezNumber(ethiopian.day),
      formattedAm: `${ethiopian.monthNameAm} ${toGeezNumber(ethiopian.day)} ${ethiopian.year} ዓ.ም`,
    },
  };
}

export function toGeezNumber(value) {
  if (!Number.isInteger(Number(value)) || Number(value) < 0) return String(value);
  const number = Number(value);
  if (number === 0) return '0';

  const units = ['', '፩', '፪', '፫', '፬', '፭', '፮', '፯', '፰', '፱'];
  const tens = ['', '፲', '፳', '፴', '፵', '፶', '፷', '፸', '፹', '፺'];
  const underHundred = (part) => `${tens[Math.floor(part / 10)]}${units[part % 10]}`;
  const underTenThousand = (part) => {
    const hundreds = Math.floor(part / 100);
    const remainder = part % 100;
    const hundredPrefix = hundreds === 0 ? '' : `${hundreds === 1 ? '' : underHundred(hundreds)}፻`;
    return hundredPrefix + underHundred(remainder);
  };

  if (number < 100) return underHundred(number);
  if (number < 10000) return underTenThousand(number);
  const tenThousands = Math.floor(number / 10000);
  const remainder = number % 10000;
  return `${tenThousands === 1 ? '' : toGeezNumber(tenThousands)}፼${remainder ? underTenThousand(remainder) : ''}`;
}

export function gregorianMonthLabel(dateString, locale = 'en-US') {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString(locale, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function gregorianWeekday(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function formatGregorianDate(
  dateString,
  options = { month: 'short', day: 'numeric', year: 'numeric' },
  locale = 'en-US',
) {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString(locale, {
    ...options,
    timeZone: 'UTC',
  });
}

