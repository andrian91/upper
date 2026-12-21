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

/* LOGIN SEMENTARA (hardcode) selama regen.syafana.sch.id berjalan sendiri.
 * Username/password tetap: vp / bella -> masuk sebagai admin.
 * Bisa diganti lewat .env (FIXED_LOGIN_USER / FIXED_LOGIN_PASS) atau dimatikan: FIXED_LOGIN=off
 * Nanti diganti login dari EduCore (SSO). */
const FIXED_ON = String(process.env.FIXED_LOGIN || 'on').toLowerCase() !== 'off';
const FIXED_USER = process.env.FIXED_LOGIN_USER || 'vp';
const FIXED_PASS = process.env.FIXED_LOGIN_PASS || 'bella';
async function fixedUser() {
  let u = await one('SELECT * FROM users WHERE username = ?', [FIXED_USER]);
  if (!u) {
    await q("INSERT INTO users (username, full_name, role, password_hash) VALUES (?, 'Vice Principal', 'admin', ?)", [FIXED_USER, await bcrypt.hash(FIXED_PASS, 10)]);
    u = await one('SELECT * FROM users WHERE username = ?', [FIXED_USER]);
  } else if (u.role !== 'admin' || !u.is_active) {
    await q("UPDATE users SET role = 'admin', is_active = 1 WHERE id = ?", [u.id]);
    u.role = 'admin'; u.is_active = 1;
  }
  return u;
}

router.post('/login', wrap(async (req, res) => {
  if (limited(req.ip)) throw new HttpError(429, 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.');
  const { username, password } = req.body || {};
  if (!username || !password) throw bad('Username dan password wajib diisi.');
  if (FIXED_ON && String(username).trim() === FIXED_USER && String(password) === FIXED_PASS) {
    const fu = await fixedUser();
    await q('UPDATE users SET last_login_at = NOW() WHERE id = ?', [fu.id]);
    res.cookie(COOKIE, sign(fu), { httpOnly: true, sameSite: 'lax', secure: req.secure, maxAge: 7 * 24 * 3600 * 1000 });
    audit(fu.id, 'login', 'user', fu.id, { fixed: true });
    return res.json({ user: { id: fu.id, username: fu.username, full_name: fu.full_name, role: fu.role } });
  }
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
