const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');

function sendAuthError(res, message) {
  return res.status(401).json({ error: message });
}

function validEmail(value) {
  return typeof value === 'string' &&
    value.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function createToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is missing');
  return jwt.sign(
    { sub: user.id, email: user.email },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' },
  );
}

function publicUser(user) {
  return { id: user.id, full_name: user.full_name, email: user.email };
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    if (!validEmail(email) ||
        typeof password !== 'string' || !password) {
      return sendAuthError(res, 'A valid email and password are required');
    }
    const user = await userModel.findByEmail(email.trim().toLowerCase());
    if (!user || !await bcrypt.compare(password, user.password_hash)) {
      return sendAuthError(res, 'Invalid email or password');
    }
    res.json({ token: createToken(user), user: publicUser(user) });
  } catch (error) {
    next(error);
  }
}

async function register(req, res, next) {
  try {
    const { full_name: fullName, email, password } = req.body || {};
    if (typeof fullName !== 'string' || !fullName.trim() || fullName.trim().length > 150) {
      return res.status(400).json({ error: 'full_name must be a non-empty string of at most 150 characters' });
    }
    if (!validEmail(email)) {
      return res.status(400).json({ error: 'A valid email address of at most 254 characters is required' });
    }
    if (typeof password !== 'string' ||
        password.length < 8 ||
        Buffer.byteLength(password, 'utf8') > 72) {
      return res.status(400).json({ error: 'password must contain at least 8 characters and at most 72 UTF-8 bytes' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await userModel.create(fullName.trim(), normalizedEmail, passwordHash);
    res.status(201).json({ token: createToken(user), user: publicUser(user) });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }
    next(error);
  }
}

function me(req, res) {
  res.json({ user: req.user });
}

module.exports = { login, me, register };
