// Script untuk import database.sql ke Railway MySQL
require('dotenv').config();
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

const config = {
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  multipleStatements: true,
};

(async () => {
  const conn = await mysql.createConnection(config);
  const sql = fs.readFileSync(path.join(__dirname, 'database.sql'), 'utf8');
  await conn.query(sql);
  console.log('✅ Database imported successfully!');
  await conn.end();
})().catch(err => { console.error('❌ Error:', err.message); process.exit(1); });
