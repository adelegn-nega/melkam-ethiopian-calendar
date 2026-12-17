const ETHIOPIAN_TIME_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Addis_Ababa',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

export function getEthiopianClockParts(date) {
  const parts = Object.fromEntries(
    ETHIOPIAN_TIME_FORMATTER.formatToParts(date).map(({ type, value }) => [type, value]),
  );
  const hour24 = Number(parts.hour);

  return {
    hour: (hour24 + 6) % 12 || 12,
    minute: Number(parts.minute),
    second: Number(parts.second),
    period: hour24 >= 6 && hour24 < 18 ? 'daytime' : 'nighttime',
  };
}
