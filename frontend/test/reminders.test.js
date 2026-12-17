import test from 'node:test';
import assert from 'node:assert/strict';
import { collectDueReminders, getReminderSchedule } from '../src/utils/reminders.js';

const eventAt = new Date(2030, 0, 2, 10, 0).getTime();
const eventDate = '2030-01-02';

function makeEvent(overrides = {}) {
  return {
    id: 8,
    gregorian_date: eventDate,
    event_time: '10:00:00',
    reminder_offset_minutes: 15,
    ...overrides,
  };
}

test('calculates the reminder instant using local event date and time', () => {
  const schedule = getReminderSchedule(makeEvent());

  assert.equal(schedule.eventAt, eventAt);
  assert.equal(schedule.reminderAt, eventAt - 15 * 60 * 1000);
  assert.equal(getReminderSchedule(makeEvent({ reminder_offset_minutes: 0 })).reminderAt, eventAt);
  assert.equal(getReminderSchedule(makeEvent({ reminder_offset_minutes: 60 })).reminderAt, eventAt - 60 * 60 * 1000);
  assert.equal(getReminderSchedule(makeEvent({ reminder_offset_minutes: 1440 })).reminderAt, eventAt - 24 * 60 * 60 * 1000);
});

test('collects a due reminder once and does not repeat it', () => {
  const event = makeEvent();
  const notifiedKeys = new Set();
  const now = eventAt - 15 * 60 * 1000;

  assert.equal(collectDueReminders([event], now, notifiedKeys).length, 1);
  assert.equal(collectDueReminders([event], now, notifiedKeys).length, 0);
});

test('ignores reminders without a valid event time or supported offset', () => {
  assert.equal(getReminderSchedule(makeEvent({ event_time: null })), null);
  assert.equal(getReminderSchedule(makeEvent({ event_time: '25:00' })), null);
  assert.equal(getReminderSchedule(makeEvent({ reminder_offset_minutes: 10 })), null);
  assert.equal(getReminderSchedule(makeEvent({ gregorian_date: '2030-02-30' })), null);
});

test('skips stale reminders but allows a recent at-event reminder', () => {
  const notifiedKeys = new Set();
  const staleEvent = makeEvent();
  const atEvent = makeEvent({ id: 9, reminder_offset_minutes: 0 });

  assert.equal(collectDueReminders([staleEvent], eventAt, notifiedKeys).length, 0);
  assert.equal(collectDueReminders([atEvent], eventAt + 60_000, notifiedKeys).length, 1);
});
