const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function migrateV2() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });

  const sql = fs.readFileSync(path.join(__dirname, '../../database/migration_v2.sql'), 'utf8');
  const statements = sql.split(';').map((s) => s.trim()).filter(Boolean);

  console.log('Running v2 migration...');
  for (const statement of statements) {
    try {
      await connection.query(statement);
    } catch (err) {
      if (err.code === 'ER_DUP_FIELDNAME' || err.code === 'ER_TABLE_EXISTS_ERROR') {
        console.log('Skipping (already exists):', statement.slice(0, 60) + '...');
      } else {
        throw err;
      }
    }
  }
  console.log('V2 migration completed.');
  await connection.end();
}

migrateV2().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
