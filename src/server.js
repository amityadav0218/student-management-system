const config = require('./config/env');
const { testConnection } = require('./config/db');
const { createApp } = require('./app');

async function startServer() {
  const app = createApp();

  try {
    await testConnection();
    console.log(`Connected to MySQL (${config.db.host}:${config.db.port}/${config.db.database}).`);
  } catch (err) {
    console.warn(
      `[Warning] MySQL connection check failed (${err.message}). ` +
        'Ensure MySQL is running and run "npm run db:init" to initialize the schema.'
    );
  }

  app.listen(config.port, () => {
    console.log(`Enterprise Student Management System running at http://localhost:${config.port}`);
  });
}

startServer();
