const MONTHS_AM = [
  'መስከረም', 'ጥቅምት', 'ኅዳር', 'ታኅሣሥ', 'ጥር', 'የካቲት',
  'መጋቢት', 'ሚያዝያ', 'ግንቦት', 'ሰኔ', 'ሐምሌ', 'ነሐሴ', 'ጳጉሜ',
];
const MONTHS_EN = [
  'Meskerem', 'Tikimt', 'Hidar', 'Tahsas', 'Tir', 'Yekatit',
  'Megabit', 'Miazia', 'Ginbot', 'Sene', 'Hamle', 'Nehasse', 'Pagume',
];
const DAY_MS = 24 * 60 * 60 * 1000;
const ANCHOR_ETH_YEAR = 2019;
const ANCHOR_GREGORIAN = Date.UTC(2026, 8, 11);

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

function getEthMonthLength(year, month) {
  if (!Number.isInteger(year) || year < 1 || !Number.isInteger(month) || month < 1 || month > 13) {
    return 0;
  }
  if (month < 13) return 30;
  return year % 4 === 3 ? 6 : 5;
}

function daysBeforeEthYear(year) {
  return 365 * (year - 1) + Math.floor(year / 4);
}

function validateEthDate(year, month, day) {
  if (![year, month, day].every(isInteger)) return false;
  year = Number(year);
  month = Number(month);
  day = Number(day);
  return year >= 1 && month >= 1 && month <= 13 &&
    day >= 1 && day <= getEthMonthLength(year, month);
}

function validateGregorianDate(year, month, day) {
  if (![year, month, day].every(isInteger)) return false;
  year = Number(year);
  month = Number(month);
  day = Number(day);
  if (year < 1 || month < 1 || month > 12 || day < 1) return false;
  const lengths = [31, isGregorianLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= lengths[month - 1];
}

function ethDateOffset(year, month, day) {
  return daysBeforeEthYear(year) - daysBeforeEthYear(ANCHOR_ETH_YEAR) +
    (month - 1) * 30 + day - 1;
}

function toGregorian(ethYear, ethMonth, ethDay) {
  const year = Number(ethYear);
  const month = Number(ethMonth);
  const day = Number(ethDay);
  if (!validateEthDate(year, month, day)) {
    throw new RangeError('Invalid Ethiopian date');
  }

  const date = new Date(ANCHOR_GREGORIAN + ethDateOffset(year, month, day) * DAY_MS);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    date: formatGregorianDate(date),
  };
}

function toEthiopian(gYear, gMonth, gDay) {
  const year = Number(gYear);
  const month = Number(gMonth);
  const day = Number(gDay);
  if (!validateGregorianDate(year, month, day)) {
    throw new RangeError('Invalid Gregorian date');
  }

  const targetDate = new Date(0);
  targetDate.setUTCFullYear(year, month - 1, day);
  targetDate.setUTCHours(0, 0, 0, 0);
  const target = targetDate.getTime();
  const firstEthYear = Date.parse(`${toGregorian(1, 1, 1).date}T00:00:00Z`);
  if (target < firstEthYear) {
    throw new RangeError('Gregorian date is before the supported Ethiopian calendar range');
  }
  let ethYear = year - 7;
  while (target < Date.parse(`${toGregorian(ethYear, 1, 1).date}T00:00:00Z`)) ethYear -= 1;
  while (target >= Date.parse(`${toGregorian(ethYear + 1, 1, 1).date}T00:00:00Z`)) ethYear += 1;

  const start = Date.parse(`${toGregorian(ethYear, 1, 1).date}T00:00:00Z`);
  const offset = Math.floor((target - start) / DAY_MS);
  const ethMonth = Math.floor(offset / 30) + 1;
  const ethDay = (offset % 30) + 1;
  return {
    year: ethYear,
    month: ethMonth,
    day: ethDay,
    monthNameAm: MONTHS_AM[ethMonth - 1],
    monthNameEn: MONTHS_EN[ethMonth - 1],
    geezDay: toGeezNumber(ethDay),
  };
}

function formatGregorianDate(date) {
  return `${String(date.getUTCFullYear()).padStart(4, '0')}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

function toGeezNumber(value) {
  if (!Number.isInteger(Number(value)) || Number(value) < 0) {
    throw new RangeError('Ge’ez numerals require a non-negative integer');
  }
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

function addGregorianDays(dateString, days) {
  const date = new Date(`${dateString}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return formatGregorianDate(date);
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
  const julianAsGregorian = new Date(0);
  julianAsGregorian.setUTCFullYear(year, julianMonth - 1, julianDay + gregorianOffset);
  julianAsGregorian.setUTCHours(0, 0, 0, 0);
  return formatGregorianDate(julianAsGregorian);
}

function makeHoliday(nameAm, nameEn, ethYear, ethMonth, ethDay) {
  const gregorian = toGregorian(ethYear, ethMonth, ethDay);
  return {
    nameAm,
    nameEn,
    ethYear,
    ethMonth,
    ethDay,
    geezDay: toGeezNumber(ethDay),
    gregorianDate: gregorian.date,
    type: 'fixed',
  };
}

function calculateBahireHasab(ethYear) {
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

  return {
    ethYear: year,
    ameteAlem,
    wenber,
    abektie,
    metqi,
    mebajaHamer,
    movableHolidays: [
      {
        nameAm: 'ጾመ ነነዌ',
        nameEn: 'Nineveh',
        ethYear: ninevehEth.year,
        ethMonth: ninevehEth.month,
        ethDay: ninevehEth.day,
        geezDay: ninevehEth.geezDay,
        gregorianDate: ninevehDate,
        type: 'movable',
      },
      {
        nameAm: 'ስቅለት',
        nameEn: 'Good Friday',
        ethYear: goodFridayEth.year,
        ethMonth: goodFridayEth.month,
        ethDay: goodFridayEth.day,
        geezDay: goodFridayEth.geezDay,
        gregorianDate: goodFridayDate,
        type: 'movable',
      },
      {
        nameAm: 'ትንሣኤ / ፋሲካ',
        nameEn: 'Easter (Fasika)',
        ethYear: easterEth.year,
        ethMonth: easterEth.month,
        ethDay: easterEth.day,
        geezDay: easterEth.geezDay,
        gregorianDate: easterDate,
        type: 'movable',
      },
    ],
  };
}

function getHolidaysForYear(ethYear) {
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
  ].map(([nameAm, nameEn, month, day]) => makeHoliday(nameAm, nameEn, year, month, day));
  return [...fixed, ...calculateBahireHasab(year).movableHolidays]
    .sort((a, b) => a.gregorianDate.localeCompare(b.gregorianDate));
}

module.exports = {
  MONTHS_AM,
  MONTHS_EN,
  calculateBahireHasab,
  getEthMonthLength,
  getHolidaysForYear,
  isGregorianLeapYear,
  toGeezNumber,
  toEthiopian,
  toGregorian,
  validateEthDate,
  validateGregorianDate,
};
