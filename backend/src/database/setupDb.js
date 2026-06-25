/**
 * One-time local MySQL setup.
 * Usage: set MYSQL_ROOT_PASSWORD=your_root_password && npm run setup-db
 */
const mysql = require('mysql2/promise');
require('dotenv').config();

const ROOT_USER = process.env.MYSQL_ROOT_USER || 'root';
const ROOT_PASSWORD = process.env.MYSQL_ROOT_PASSWORD || process.env.DB_ROOT_PASSWORD || '';

const DB_NAME = process.env.DB_NAME || 'codesync';
const DB_USER = process.env.DB_USER || 'codesync';
const DB_PASSWORD = process.env.DB_PASSWORD || 'codesync_secret';

async function setup() {
  if (!ROOT_PASSWORD) {
    console.error(`
MySQL root password required.

Option A — run setup (creates DB + codesync user):
  set MYSQL_ROOT_PASSWORD=your_mysql_root_password
  npm run setup-db

Option B — use root directly in backend/.env:
  DB_USER=root
  DB_PASSWORD=your_mysql_root_password
  npm run migrate
`);
    process.exit(1);
  }

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: ROOT_USER,
    password: ROOT_PASSWORD,
  });

  console.log('Creating database and user...');
  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await connection.query(`CREATE USER IF NOT EXISTS '${DB_USER}'@'localhost' IDENTIFIED BY '${DB_PASSWORD}'`);
  await connection.query(`GRANT ALL PRIVILEGES ON \`${DB_NAME}\`.* TO '${DB_USER}'@'localhost'`);
  await connection.query('FLUSH PRIVILEGES');
  await connection.end();

  console.log(`Done. Database "${DB_NAME}" and user "${DB_USER}" are ready.`);
  console.log('Next: npm run migrate && npm run migrate:v2 && npm run seed');
}

setup().catch((err) => {
  console.error('Setup failed:', err.message);
  process.exit(1);
});
