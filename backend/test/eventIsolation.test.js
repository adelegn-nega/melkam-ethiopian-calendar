const test = require('node:test');
const assert = require('node:assert/strict');

const databasePath = require.resolve('../src/config/database');
const calls = [];
let existingEventForValidation = { event_time: '09:30:00', reminder_offset_minutes: 15 };
const pool = {
  async query(sql, values) {
    calls.push({ sql, values });
    return [[{ id: 8, user_id: 42, title: 'Private event' }], []];
  },
  async execute(sql, values) {
    calls.push({ sql, values });
    if (/^\s*INSERT/i.test(sql)) return [{ insertId: 8 }, []];
    if (/^\s*DELETE/i.test(sql)) return [{ affectedRows: 1 }, []];
    if (/SELECT event_time, reminder_offset_minutes/i.test(sql)) {
      return [[existingEventForValidation], []];
    }
    if (/^\s*SELECT/i.test(sql)) {
      return [[{
        id: 8,
        user_id: 42,
        title: 'Private event',
        event_time: '09:30:00',
        reminder_offset_minutes: 15,
      }], []];
    }
    return [{ affectedRows: 0 }, []];
  },
};

require.cache[databasePath] = {
  id: databasePath,
  filename: databasePath,
  loaded: true,
  exports: pool,
};
const eventController = require('../src/controllers/eventController');

function response() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
    end() {
      return this;
    },
  };
}

async function invoke(handler, req) {
  const res = response();
  let nextError;
  await handler(req, res, (error) => { nextError = error; });
  if (nextError) throw nextError;
  return res;
}

test('all event reads and mutations are constrained to the authenticated owner', async () => {
  calls.length = 0;
  const base = { user: { id: 42 }, params: { id: '8' }, query: {} };
  await invoke(eventController.listEvents, { ...base, query: { eth_year: '2019', eth_month: '1' } });
  await invoke(eventController.getEvent, base);
  await invoke(eventController.createEvent, {
    ...base,
    body: {
      title: 'New event',
      eth_year: 2019,
      eth_month: 1,
      eth_day: 1,
      event_time: '09:30',
      reminder_offset_minutes: 15,
    },
  });
  await invoke(eventController.listUpcomingEvents, {
    ...base,
    query: { from: '2026-09-11' },
  });
  const updateResponse = await invoke(eventController.updateEvent, {
    ...base,
    body: { title: 'Private event', reminder_offset_minutes: 60 },
  });
  await invoke(eventController.deleteEvent, base);

  assert.equal(updateResponse.statusCode, 200);
  const readsAndMutations = calls.filter(({ sql }) => /SELECT|UPDATE|DELETE/i.test(sql));
  assert.equal(readsAndMutations.length, 8);
  readsAndMutations.forEach(({ sql, values }) => {
    assert.match(sql, /user_id\s*=\s*\?/i);
    assert.ok(values.includes(42));
  });
  const insert = calls.find(({ sql }) => /^\s*INSERT/i.test(sql));
  assert.match(insert.sql, /user_id/);
  assert.equal(insert.values[0], 42);
  assert.match(insert.sql, /event_time,\s*reminder_offset_minutes/i);
  assert.ok(insert.values.includes('09:30'));
  assert.ok(insert.values.includes(15));
  const upcoming = calls.find(({ sql }) => /gregorian_date >= \?/i.test(sql));
  assert.match(upcoming.sql, /user_id\s*=\s*\?/i);
  assert.deepEqual(upcoming.values, [42, '2026-09-11']);
});

test('upcoming event reads reject invalid dates and event time/reminder values', async () => {
  calls.length = 0;
  existingEventForValidation = { event_time: null, reminder_offset_minutes: null };
  const base = { user: { id: 42 }, params: {}, query: {} };
  const invalidDate = await invoke(eventController.listUpcomingEvents, {
    ...base,
    query: { from: '2026-02-30' },
  });
  const invalidReminder = await invoke(eventController.createEvent, {
    ...base,
    body: {
      title: 'Invalid reminder',
      eth_year: 2019,
      eth_month: 1,
      eth_day: 1,
      event_time: '25:00',
      reminder_offset_minutes: 10,
    },
  });
  const missingReminderTime = await invoke(eventController.createEvent, {
    ...base,
    body: {
      title: 'Missing reminder time',
      eth_year: 2019,
      eth_month: 1,
      eth_day: 1,
      reminder_offset_minutes: 15,
    },
  });
  const invalidReminderUpdate = await invoke(eventController.updateEvent, {
    ...base,
    params: { id: '8' },
    body: { reminder_offset_minutes: 60 },
  });

  assert.equal(invalidDate.statusCode, 400);
  assert.equal(invalidReminder.statusCode, 400);
  assert.equal(missingReminderTime.statusCode, 400);
  assert.equal(missingReminderTime.body.error, 'event_time is required when a reminder is set');
  assert.equal(invalidReminderUpdate.statusCode, 400);
  assert.equal(invalidReminderUpdate.body.error, 'event_time is required when a reminder is set');
  assert.equal(calls.length, 1);
  assert.match(calls[0].sql, /user_id\s*=\s*\?/i);
});
