const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const jwtSecret = process.env.JWT_SECRET || '';
const isPlaceholderJwtSecret = /^(replace|change[-_ ]?me|your[-_ ]|secret$|password$)/i
  .test(jwtSecret.trim());
if (process.env.NODE_ENV === 'production' &&
    (Buffer.byteLength(jwtSecret, 'utf8') < 32 || isPlaceholderJwtSecret)) {
  throw new Error('JWT_SECRET must be a non-placeholder random value of at least 32 characters in production.');
}

const app = require('./src/app');

const port = Number(process.env.PORT || 5000);
const server = app.listen(port, '0.0.0.0', () => {
  console.log(`Ethiopian Calendar API listening on port ${port}`);
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${port} is already in use.`);
  } else {
    console.error('Failed to start Ethiopian Calendar API:', error);
  }
  process.exitCode = 1;
});
