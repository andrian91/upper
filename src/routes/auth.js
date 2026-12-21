'use strict';
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { q, one } = require('../config/db');
const { wrap, bad, HttpError } = require('../utils/http');
const { COOKIE, sign, requireAuth } = require('../middleware/auth');
const { audit } = require('../utils/audit');

/* pembatas percobaan login sederhana (per IP, di memori) */
const tries = new Map();
function limited(ip) {
  const now = Date.now(), t = tries.get(ip) || { n: 0, at: now };
  if (now - t.at > 15 * 60 * 1000) { t.n = 0; t.at = now; }
  t.n++; tries.set(ip, t);
  return t.n > 20;
}

router.post('/login', wrap(async (req, res) => {
  if (limited(req.ip)) throw new HttpError(429, 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.');
  const { username, password } = req.body || {};
  if (!username || !password) throw bad('Username dan password wajib diisi.');
  const u = await one('SELECT * FROM users WHERE username = ?', [String(username).trim()]);
  if (!u || !u.is_active || !(await bcrypt.compare(String(password), u.password_hash))) throw new HttpError(401, 'Username atau password salah.');
  await q('UPDATE users SET last_login_at = NOW() WHERE id = ?', [u.id]);
  const token = sign(u);
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: req.secure, maxAge: 7 * 24 * 3600 * 1000 });
  audit(u.id, 'login', 'user', u.id);
  res.json({ user: { id: u.id, username: u.username, full_name: u.full_name, role: u.role } });
}));

router.post('/logout', (req, res) => { res.clearCookie(COOKIE); res.json({ ok: true }); });

router.get('/me', requireAuth, (req, res) => res.json({ user: req.user }));

router.post('/change-password', requireAuth, wrap(async (req, res) => {
  const { oldPassword, newPassword } = req.body || {};
  if (!newPassword || String(newPassword).length < 8) throw bad('Password baru minimal 8 karakter.');
  const u = await one('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
  if (!(await bcrypt.compare(String(oldPassword || ''), u.password_hash))) throw bad('Password lama salah.');
  await q('UPDATE users SET password_hash = ? WHERE id = ?', [await bcrypt.hash(String(newPassword), 10), req.user.id]);
  res.json({ ok: true });
}));

module.exports = router;
