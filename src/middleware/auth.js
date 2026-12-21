'use strict';
const jwt = require('jsonwebtoken');
const { one } = require('../config/db');
const { HttpError, forbidden, notFound } = require('../utils/http');

const COOKIE = 'sy_token';

function sign(user) {
  return jwt.sign({ uid: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES || '7d' });
}

/* wajib login: token dari cookie httpOnly atau header Authorization: Bearer */
async function requireAuth(req, res, next) {
  try {
    const h = req.headers.authorization || '';
    const token = (req.cookies && req.cookies[COOKIE]) || (h.startsWith('Bearer ') ? h.slice(7) : null);
    if (!token) throw new HttpError(401, 'Silakan masuk terlebih dahulu.');
    let p;
    try { p = jwt.verify(token, process.env.JWT_SECRET); } catch (e) { throw new HttpError(401, 'Sesi berakhir, silakan masuk lagi.'); }
    const u = await one('SELECT id, username, full_name, role, is_active FROM users WHERE id = ?', [p.uid]);
    if (!u || !u.is_active) throw new HttpError(401, 'Akun tidak aktif.');
    req.user = u;
    next();
  } catch (e) { next(e); }
}

const requireRole = (...roles) => (req, res, next) => roles.includes(req.user.role) ? next() : next(forbidden());

/* ---- aturan akses ----
 * admin : semua
 * wali  : semua mapel & siswa di kelas yang ia pegang (homeroom_user_id)
 * guru  : mapel yang diampu (teacher_user_id); bisa melihat daftar siswa kelas tsb
 */
async function classAccess(user, classId) {
  const c = await one('SELECT * FROM classes WHERE id = ?', [classId]);
  if (!c) throw notFound('Kelas tidak ditemukan.');
  if (user.role === 'admin') return { cls: c, manage: true, read: true };
  const homeroom = c.homeroom_user_id === user.id;
  if (homeroom) return { cls: c, manage: true, read: true };
  const t = await one('SELECT 1 AS x FROM subjects WHERE class_id = ? AND teacher_user_id = ? LIMIT 1', [classId, user.id]);
  if (t) return { cls: c, manage: false, read: true };
  throw forbidden();
}

async function subjectAccess(user, subjectId, needEdit) {
  const s = await one('SELECT s.*, c.homeroom_user_id, c.layout, c.name AS class_name FROM subjects s JOIN classes c ON c.id = s.class_id WHERE s.id = ?', [subjectId]);
  if (!s) throw notFound('Mapel tidak ditemukan.');
  const edit = user.role === 'admin' || s.teacher_user_id === user.id || s.homeroom_user_id === user.id;
  if (needEdit && !edit) throw forbidden('Hanya guru pengampu, wali kelas, atau admin yang boleh mengubah mapel ini.');
  if (!edit) await classAccess(user, s.class_id); // minimal boleh membaca
  return { subject: s, edit };
}

module.exports = { COOKIE, sign, requireAuth, requireRole, classAccess, subjectAccess };
