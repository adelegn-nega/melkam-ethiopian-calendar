const test = require('node:test');
const assert = require('node:assert/strict');

const databasePath = require.resolve('../src/config/database');
const calls = [];
const pool = {
  async query(sql, values) {
    calls.push({ sql, values });
    return [[], []];
  },
  async execute(sql, values) {
    calls.push({ sql, values });
    return [/^\s*INSERT/i.test(sql) ? { insertId: 7 } : { affectedRows: 0 }, []];
  },
};

require.cache[databasePath] = {
  id: databasePath,
  filename: databasePath,
  loaded: true,
  exports: pool,
};
const customHolidayModel = require('../src/models/customHolidayModel');

test('scopes every custom holiday query and mutation to its owner', async () => {
  calls.length = 0;
  await customHolidayModel.list(42);
  await customHolidayModel.listByMonth(4, 42);
  await customHolidayModel.findById(7, 42);
  await customHolidayModel.create({
    name_am: 'በዓል',
    name_en: 'Holiday',
    eth_month: 4,
    eth_day: 2,
    is_public_holiday: false,
  }, 42);
  await customHolidayModel.update(7, 42, { name_en: 'Updated' });
  await customHolidayModel.remove(7, 42);

  const scopedCalls = calls.filter(({ sql }) => /SELECT|UPDATE|DELETE/i.test(sql));
  assert.equal(scopedCalls.length, 7);
  scopedCalls.forEach(({ sql, values }) => {
    assert.match(sql, /user_id\s*=\s*\?/i);
    assert.ok(values.includes(42));
  });
  const insert = calls.find(({ sql }) => /^\s*INSERT/i.test(sql));
  assert.match(insert.sql, /user_id/);
  assert.equal(insert.values[0], 42);
});
