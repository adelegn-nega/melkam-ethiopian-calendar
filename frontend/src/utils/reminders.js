const VALID_REMINDER_OFFSETS = new Set([0, 15, 60, 1440]);
const REMINDER_CATCH_UP_MS = 5 * 60 * 1000;

export function getReminderSchedule(event) {
  const offset = Number(event?.reminder_offset_minutes);
  if (!VALID_REMINDER_OFFSETS.has(offset) || event?.reminder_offset_minutes == null) return null;
  if (event.id == null || typeof event.event_time !== 'string') return null;

  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(event.gregorian_date || ''));
  const timeMatch = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(event.event_time);
  if (!dateMatch || !timeMatch) return null;

  const [, yearText, monthText, dayText] = dateMatch;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  const second = Number(timeMatch[3] || 0);
  const eventDate = new Date(year, month - 1, day, hour, minute, second);
  if (year < 100) eventDate.setFullYear(year);
  if (eventDate.getFullYear() !== year || eventDate.getMonth() !== month - 1 ||
      eventDate.getDate() !== day || eventDate.getHours() !== hour ||
      eventDate.getMinutes() !== minute || eventDate.getSeconds() !== second) {
    return null;
  }

  const eventAt = eventDate.getTime();
  const reminderAt = eventAt - offset * 60 * 1000;
  return {
    eventAt,
    reminderAt,
    offset,
    key: `${event.id}:${reminderAt}`,
  };
}

export function collectDueReminders(events, now, notifiedKeys) {
  const dueReminders = [];
  events.forEach((event) => {
    const schedule = getReminderSchedule(event);
    if (!schedule || notifiedKeys.has(schedule.key) || schedule.reminderAt > now ||
        now - schedule.reminderAt > REMINDER_CATCH_UP_MS) {
      return;
    }
    if (schedule.eventAt <= now &&
        (schedule.offset !== 0 || now - schedule.eventAt > REMINDER_CATCH_UP_MS)) {
      return;
    }

    notifiedKeys.add(schedule.key);
    dueReminders.push({ event, ...schedule });
  });
  return dueReminders;
}
