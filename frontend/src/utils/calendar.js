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

