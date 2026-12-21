/* Membuat akun admin, tahun ajaran aktif, 12 kelas, dan semua mapel per kelas */
'use strict';
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { q, one, pool } = require('../src/config/db');
const { seedYear } = require('../src/services/seeder');
(async () => {
  const u = process.env.ADMIN_USERNAME || 'admin';
  if (!(await one('SELECT id FROM users WHERE username = ?', [u]))) {
    await q("INSERT INTO users (username, full_name, role, password_hash) VALUES (?,?, 'admin', ?)",
      [u, process.env.ADMIN_NAME || 'Administrator', await bcrypt.hash(process.env.ADMIN_PASSWORD || 'GantiSegera123!', 10)]);
    console.log('✓ akun admin dibuat: ' + u);
  } else console.log('• akun admin sudah ada');
  const name = process.env.ACADEMIC_YEAR || '2026/2027', sem = Number(process.env.SEMESTER || 1);
  let y = await one('SELECT id FROM academic_years WHERE name = ? AND semester = ?', [name, sem]);
  if (!y) { const r = await q('INSERT INTO academic_years (name, semester, is_active) VALUES (?,?,1)', [name, sem]); y = { id: r.insertId }; }
  await q('UPDATE academic_years SET is_active = (id = ?)', [y.id]);
  const n = await seedYear(y.id);
  console.log('✓ tahun ajaran ' + name + ' semester ' + sem + ' aktif · ' + n + ' mapel baru dibuat');
  await pool.end();
})().catch(e => { console.error('Gagal:', e.message); process.exit(1); });
