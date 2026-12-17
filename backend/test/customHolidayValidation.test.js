const test = require('node:test');
const assert = require('node:assert/strict');

const modelPath = require.resolve('../src/models/customHolidayModel');
const calls = [];
let existingHoliday = {
  id: 8,
  name_am: 'የሙከራ በዓል',
  name_en: 'Test holiday',
  eth_month: 13,
  eth_day: 5,
  is_public_holiday: false,
};
const model = {
  async create(data, userId) {
    calls.push({ method: 'create', data, userId });
    return { id: 8, ...data };
  },
  async findById(id, userId) {
    calls.push({ method: 'findById', id, userId });
    return existingHoliday;
  },
  async update(id, userId, data) {
    calls.push({ method: 'update', id, userId, data });
    return { ...existingHoliday, ...data };
  },
};

require.cache[modelPath] = {
  id: modelPath,
  filename: modelPath,
  loaded: true,
  exports: model,
};
const controller = require('../src/controllers/customHolidayController');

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
  };
}

async function invoke(handler, req) {
  const res = response();
  let nextError;
  await handler(req, res, (error) => { nextError = error; });
  if (nextError) throw nextError;
  return res;
}

const baseRequest = {
  user: { id: 42 },
  params: {},
  query: {},
};

test('allows Pagume 6 as a recurring leap-year-only custom holiday', async () => {
  calls.length = 0;
  const result = await invoke(controller.createCustomHoliday, {
    ...baseRequest,
    body: {
      name_am: 'የሙከራ በዓል',
      name_en: 'Test holiday',
      eth_month: 13,
      eth_day: 6,
    },
  });

  assert.equal(result.statusCode, 201);
  assert.equal(calls[0].data.eth_day, 6);
});

test('rejects invalid Pagume days on create and partial update', async () => {
  calls.length = 0;
  const invalidCreate = await invoke(controller.createCustomHoliday, {
    ...baseRequest,
    body: {
      name_am: 'የሙከራ በዓል',
      name_en: 'Test holiday',
      eth_month: 13,
      eth_day: 7,
    },
  });
  const invalidUpdate = await invoke(controller.updateCustomHoliday, {
    ...baseRequest,
    params: { id: '8' },
    body: { eth_day: 7 },
  });

  assert.equal(invalidCreate.statusCode, 400);
  assert.equal(invalidCreate.body.error, 'eth_day must be between 1 and 6 for Pagume');
  assert.equal(invalidUpdate.statusCode, 400);
  assert.equal(invalidUpdate.body.error, 'eth_day must be between 1 and 6 for Pagume');
  assert.equal(calls.filter(({ method }) => method === 'update').length, 0);
});

test('validates a partial month update against the existing holiday day', async () => {
  existingHoliday = { ...existingHoliday, eth_day: 7 };
  calls.length = 0;
  const result = await invoke(controller.updateCustomHoliday, {
    ...baseRequest,
    params: { id: '8' },
    body: { eth_month: 13 },
  });

  assert.equal(result.statusCode, 400);
  assert.equal(result.body.error, 'eth_day must be between 1 and 6 for Pagume');
  assert.ok(calls.some(({ method, userId }) => method === 'findById' && userId === 42));
});
