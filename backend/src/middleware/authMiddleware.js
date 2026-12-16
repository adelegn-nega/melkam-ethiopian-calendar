const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');

function unauthorized(message) {
  const error = new Error(message);
  error.status = 401;
  return error;
}

async function loadUser(req, next, required) {
  try {
    const header = req.get('authorization');
    if (!header || !header.startsWith('Bearer ')) {
      if (!required && !header) {
        next();
        return;
      }
      throw unauthorized('Authentication is required');
    }
    const token = header.slice(7).trim();
    if (!token) throw unauthorized('Authentication is required');
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error('JWT_SECRET is missing');
    const payload = jwt.verify(token, secret);
    const user = await userModel.findById(Number(payload.sub));
    if (!user) throw unauthorized('The authenticated user no longer exists');
    req.user = { id: user.id, full_name: user.full_name, email: user.email };
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      next(unauthorized('The authentication token is invalid or expired'));
      return;
    }
    next(error);
  }
}

function authMiddleware(req, res, next) {
  return loadUser(req, next, true);
}

function optionalAuthMiddleware(req, res, next) {
  return loadUser(req, next, false);
}

authMiddleware.optional = optionalAuthMiddleware;

module.exports = authMiddleware;
