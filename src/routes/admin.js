/* Menu Admin: pengguna, tahun ajaran, kelas (wali), pengaturan sekolah */
'use strict';
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { q, one } = require('../config/db');
const { wrap, bad, notFound } = require('../utils/http');
const { requireRole } = require('../middleware/auth');
const { audit } = require('../utils/audit');
const { seedClassSubjects } = require('../services/seeder');

router.use(requireRole('admin'));

/* ---------- pengguna ---------- */
router.get('/users', wrap(async (req, res) => {
  res.json(await q('SELECT id, username, full_name, email, role, is_active, last_login_at FROM users ORDER BY role, full_name'));
}));
router.post('/users', wrap(async (req, res) => {
  const { username, full_name, email, role, password } = req.body || {};
  if (!username || !full_name || !password) throw bad('Username, nama, dan password wajib diisi.');
  if (String(password).length < 8) throw bad('Password minimal 8 karakter.');
  if (!['admin', 'wali', 'guru'].includes(role)) throw bad('Peran tidak dikenal.');
  if (await one('SELECT id FROM users WHERE username = ?', [username])) throw bad('Username sudah dipakai.');
  const r = await q('INSERT INTO users (username, full_name, email, role, password_hash) VALUES (?,?,?,?,?)',
    [String(username).trim(), full_name, email || null, role, await bcrypt.hash(String(password), 10)]);
  audit(req.user.id, 'create', 'user', r.insertId, { username, role });
  res.json({ id: r.insertId });
}));
router.put('/users/:id', wrap(async (req, res) => {
  const { full_name, email, role, is_active, password } = req.body || {};
  const u = await one('SELECT id FROM users WHERE id = ?', [req.params.id]);
  if (!u) throw notFound();
  const set = [], val = [];
  if (full_name !== undefined) { set.push('full_name = ?'); val.push(full_name); }
  if (email !== undefined) { set.push('email = ?'); val.push(email || null); }
  if (role !== undefined) { if (!['admin', 'wali', 'guru'].includes(role)) throw bad('Peran tidak dikenal.'); set.push('role = ?'); val.push(role); }
  if (is_active !== undefined) { set.push('is_active = ?'); val.push(is_active ? 1 : 0); }
  if (password) { if (String(password).length < 8) throw bad('Password minimal 8 karakter.'); set.push('password_hash = ?'); val.push(await bcrypt.hash(String(password), 10)); }
  if (set.length) await q('UPDATE users SET ' + set.join(', ') + ' WHERE id = ?', val.concat([u.id]));
  audit(req.user.id, 'update', 'user', u.id);
  res.json({ ok: true });
}));

/* ---------- tahun ajaran ---------- */
router.get('/years', wrap(async (req, res) => res.json(await q('SELECT * FROM academic_years ORDER BY name DESC, semester DESC'))));
router.post('/years', wrap(async (req, res) => {
  const { name, semester, activate, seedClasses } = req.body || {};
  if (!/^\d{4}\/\d{4}$/.test(String(name || ''))) throw bad('Format tahun ajaran: 2026/2027');
  const r = await q('INSERT INTO academic_years (name, semester, is_active) VALUES (?,?,0)', [name, Number(semester) === 2 ? 2 : 1]);
  if (activate) { await q('UPDATE academic_years SET is_active = 0'); await q('UPDATE academic_years SET is_active = 1 WHERE id = ?', [r.insertId]); }
  if (seedClasses) await require('../services/seeder').seedYear(r.insertId);
  res.json({ id: r.insertId });
}));
router.post('/years/:id/activate', wrap(async (req, res) => {
  await q('UPDATE academic_years SET is_active = 0');
  await q('UPDATE academic_years SET is_active = 1 WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
}));

/* ---------- kelas: tetapkan wali kelas ---------- */
router.put('/classes/:id', wrap(async (req, res) => {
  const { homeroom_user_id, homeroom_name } = req.body || {};
  await q('UPDATE classes SET homeroom_user_id = ?, homeroom_name = ? WHERE id = ?', [homeroom_user_id || null, homeroom_name || null, req.params.id]);
  audit(req.user.id, 'update', 'class', req.params.id, { homeroom_user_id });
  res.json({ ok: true });
}));
router.post('/classes/:id/seed-subjects', wrap(async (req, res) => {
  res.json({ added: await seedClassSubjects(Number(req.params.id)) });
}));

/* ---------- pengaturan sekolah ---------- */
router.get('/settings', wrap(async (req, res) => res.json(await q('SELECT * FROM settings ORDER BY setting_key'))));
router.put('/settings', wrap(async (req, res) => {
  const b = req.body || {};
  for (const k of Object.keys(b)) {
    if (!/^[a-z0-9_]{2,60}$/.test(k)) continue;
    await q('INSERT INTO settings (setting_key, setting_value) VALUES (?,?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)', [k, String(b[k] == null ? '' : b[k])]);
  }
  res.json({ ok: true });
}));

router.get('/logs', wrap(async (req, res) => {
  res.json(await q(`SELECT l.*, u.full_name FROM audit_logs l LEFT JOIN users u ON u.id = l.user_id ORDER BY l.id DESC LIMIT 200`));
}));

module.exports = router;
