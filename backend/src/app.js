const express = require('express');
const cors = require('cors');
const apiRoutes = require('./routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const frontendOriginConfig = process.env.FRONTEND_ORIGIN;
const configuredOrigins = frontendOriginConfig && frontendOriginConfig.trim()
  ? frontendOriginConfig
  : (process.env.NODE_ENV === 'production'
    ? ''
    : 'http://localhost:5173,http://127.0.0.1:5173');
const allowedOrigins = configuredOrigins
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)
  .map((origin) => {
    let parsedOrigin;
    try {
      parsedOrigin = new URL(origin);
    } catch {
      throw new Error('FRONTEND_ORIGIN must contain valid HTTP(S) origins.');
    }
    if (!['http:', 'https:'].includes(parsedOrigin.protocol) ||
        parsedOrigin.username || parsedOrigin.password) {
      throw new Error('FRONTEND_ORIGIN must contain HTTP(S) origins without credentials.');
    }
    return parsedOrigin.origin;
  });

if (process.env.NODE_ENV === 'production' && allowedOrigins.length === 0) {
  throw new Error('FRONTEND_ORIGIN must contain at least one deployed frontend origin in production.');
}
const allowedOriginSet = new Set(allowedOrigins);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOriginSet.has(origin)) {
      callback(null, true);
      return;
    }
    const error = new Error('Origin is not allowed by CORS');
    error.status = 403;
    callback(error);
  },
}));
app.use(express.json({ limit: '1mb' }));
app.use('/api', apiRoutes);
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
app.use(errorHandler);

module.exports = app;
