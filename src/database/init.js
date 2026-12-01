const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const config = require('../config/env');

async function initializeDatabase() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const seedPath = path.join(__dirname, 'seed.sql');

  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  const seedSql = fs.readFileSync(seedPath, 'utf8');

  const connection = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    multipleStatements: true,
  });

  try {
    console.log('Executing schema.sql...');
    await connection.query(schemaSql);

    const [rows] = await connection.query(
      `SELECT COUNT(*) AS count FROM ${mysql.escapeId(config.db.database)}.departments`
    );

    if (rows[0].count === 0) {
      console.log('Database empty. Executing seed.sql...');
      await connection.query(seedSql);
      console.log('Seed data inserted successfully.');
    } else {
      console.log('Database already contains data. Skipping seed.sql.');
    }

    console.log(`Database "${config.db.database}" is ready.`);
  } finally {
    await connection.end();
  }
}

if (require.main === module) {
  initializeDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Database initialization failed:', err.message);
      process.exit(1);
    });
}

module.exports = { initializeDatabase };
