const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const userModelPath = require.resolve('../src/models/userModel');
const accounts = new Map();
const userModel = {
  async findByEmail(email) {
    return accounts.get(email) || null;
  },
  async create(fullName, email, passwordHash) {
    if (accounts.has(email)) {
      const error = new Error('Duplicate email');
      error.code = 'ER_DUP_ENTRY';
      throw error;
    }
    const user = { id: accounts.size + 1, full_name: fullName, email, password_hash: passwordHash };
    accounts.set(email, user);
    return user;
  },
};

require.cache[userModelPath] = {
  id: userModelPath,
  filename: userModelPath,
  loaded: true,
  exports: userModel,
};
const authController = require('../src/controllers/authController');
const SEED_HASH = '$2a$10$0YXlTjb84UFaSM3opBaMnu/t61HFJ5ZhAytPAHQ92OqBHJDkWS4fa';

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

async function invoke(handler, body) {
  const res = response();
  let nextError;
  await handler({ body }, res, (error) => { nextError = error; });
  if (nextError) throw nextError;
  return res;
}

test('registers a normalized account with a bcrypt password and a signed token', async () => {
  process.env.JWT_SECRET = 'test-secret';
  const res = await invoke(authController.register, {
    full_name: '  Abebe Example ',
    email: ' NewUser@Example.com ',
    password: 'secure-pass',
  });

  assert.equal(res.statusCode, 201);
  assert.equal(res.body.user.email, 'newuser@example.com');
  assert.equal(res.body.user.full_name, 'Abebe Example');
  assert.equal('password_hash' in res.body.user, false);
  assert.equal(await bcrypt.compare('secure-pass', accounts.get('newuser@example.com').password_hash), true);
  assert.equal(jwt.verify(res.body.token, 'test-secret').sub, 1);
});

test('rejects invalid and duplicate registrations', async () => {
  const invalid = await invoke(authController.register, {
    full_name: 'Abebe',
    email: 'not-an-email',
    password: 'password',
  });
  const duplicate = await invoke(authController.register, {
    full_name: 'Other User',
    email: 'newuser@example.com',
    password: 'another-pass',
  });

  assert.equal(invalid.statusCode, 400);
  assert.equal(duplicate.statusCode, 409);
});

test('accepts the documented seed account password hash', async () => {
  assert.equal(await bcrypt.compare('password', SEED_HASH), true);
});
