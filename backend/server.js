const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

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
