/* Membuat semua tabel (database/schema.sql) + pengaturan awal (database/seed.sql) */
'use strict';
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
(async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 3306), user: process.env.DB_USER,
    password: process.env.DB_PASSWORD, database: process.env.DB_NAME, multipleStatements: true, charset: 'utf8mb4'
  });
  for (const f of ['schema.sql', 'seed.sql']) {
    await conn.query(fs.readFileSync(path.join(__dirname, '..', 'database', f), 'utf8'));
    console.log('✓ ' + f);
  }
  await conn.end();
})().catch(e => { console.error('Gagal:', e.message); process.exit(1); });
