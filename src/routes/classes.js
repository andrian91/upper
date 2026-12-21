/* Kelas & daftar siswa */
'use strict';
const router = require('express').Router();
const multer = require('multer');
const ExcelJS = require('exceljs');
const { q, one, tx } = require('../config/db');
const { wrap, bad, forbidden } = require('../utils/http');
const { classAccess } = require('../middleware/auth');
const { audit } = require('../utils/audit');
const RD = require('../services/reportData');
const E = require('../services/comment');
const X = require('../services/excel');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: (Number(process.env.UPLOAD_MAX_MB) || 10) * 1024 * 1024 } });

/* kelas yang boleh dilihat pengguna (tahun ajaran aktif) */
router.get('/', wrap(async (req, res) => {
  const y = await one('SELECT * FROM academic_years WHERE is_active = 1 ORDER BY id DESC LIMIT 1');
  if (!y) return res.json({ year: null, classes: [] });
  const u = req.user;
  let rows;
  if (u.role === 'admin') rows = await q('SELECT c.*, u.full_name AS homeroom_user FROM classes c LEFT JOIN users u ON u.id = c.homeroom_user_id WHERE c.academic_year_id = ? ORDER BY c.level, c.code', [y.id]);
  else rows = await q(`SELECT DISTINCT c.*, u.full_name AS homeroom_user FROM classes c LEFT JOIN users u ON u.id = c.homeroom_user_id
                       LEFT JOIN subjects s ON s.class_id = c.id
                       WHERE c.academic_year_id = ? AND (c.homeroom_user_id = ? OR s.teacher_user_id = ?) ORDER BY c.level, c.code`, [y.id, u.id, u.id]);
  const ids = rows.map(r => r.id);
  const counts = ids.length ? await q('SELECT class_id, COUNT(*) n FROM class_students WHERE class_id IN (?) GROUP BY class_id', [ids]) : [];
  const cm = {}; counts.forEach(c => { cm[c.class_id] = c.n; });
  res.json({ year: y, classes: rows.map(r => Object.assign(r, { students: cm[r.id] || 0, isHomeroom: r.homeroom_user_id === u.id })) });
}));

/* mapel yang saya ampu (beranda guru) */
router.get('/my-subjects', wrap(async (req, res) => {
  const rows = await q(`SELECT s.id, s.title, s.kind, s.page_no, c.id AS class_id, c.name AS class_name,
      (SELECT COUNT(*) FROM class_students cs WHERE cs.class_id = c.id) AS students,
      (SELECT COUNT(DISTINCT rr.student_id) FROM report_records rr JOIN ratings g ON g.record_id = rr.id WHERE rr.subject_id = s.id) AS rated
    FROM subjects s JOIN classes c ON c.id = s.class_id JOIN academic_years y ON y.id = c.academic_year_id AND y.is_active = 1
    WHERE s.teacher_user_id = ? ORDER BY c.level, c.code, s.page_no`, [req.user.id]);
  res.json(rows);
}));

router.get('/:id', wrap(async (req, res) => {
  const { cls, manage } = await classAccess(req.user, req.params.id);
  const students = await RD.classStudents(cls.id);
  const subjects = await q(`SELECT s.id, s.page_no, s.kind, s.title, s.teacher_name, s.teacher_user_id, u.full_name AS teacher_user,
      (SELECT COUNT(DISTINCT rr.student_id) FROM report_records rr JOIN ratings g ON g.record_id = rr.id WHERE rr.subject_id = s.id) AS rated
    FROM subjects s LEFT JOIN users u ON u.id = s.teacher_user_id WHERE s.class_id = ? ORDER BY s.page_no IS NULL, s.page_no, s.id`, [cls.id]);
  const canEdit = s => req.user.role === 'admin' || manage || s.teacher_user_id === req.user.id;
  res.json({ cls, manage, students, subjects: subjects.map(s => Object.assign(s, { canEdit: canEdit(s) })) });
}));

/* wali/admin: atur guru pengampu & tambah mapel */
router.post('/:id/subjects', wrap(async (req, res) => {
  const { cls, manage } = await classAccess(req.user, req.params.id);
  if (!manage) throw forbidden();
  const { title, kind, page_no } = req.body || {};
  if (!title) throw bad('Judul mapel wajib diisi.');
  const k = E.KINDS[kind] ? kind : 'general';
  const r = await q('INSERT INTO subjects (class_id, page_no, kind, title, ar_title, show_ielts) VALUES (?,?,?,?,?,?)',
    [cls.id, page_no || null, k, String(title).toUpperCase(), E.KINDS[k].ar || null, k === 'english' ? 1 : 0]);
  await RD.saveCompetencies(r.insertId, require('../services/presets').presetComps(k));
  audit(req.user.id, 'create', 'subject', r.insertId, { title });
  res.json({ id: r.insertId });
}));

/* ---------- siswa ---------- */
async function upsertStudent(conn, classId, s) {
  const nis = X.cleanNis(s.nis);
  const name = String(s.name || '').trim();
  if (!name) return null;
  const gender = X.normGender(s.gender);
  let row = null;
  if (nis) { const [r] = await conn.query('SELECT id FROM students WHERE nis = ?', [nis]); row = r[0]; }
  if (!row) {
    const [r] = await conn.query(`SELECT st.id FROM students st JOIN class_students cs ON cs.student_id = st.id
                                  WHERE cs.class_id = ? AND st.full_name = ? AND (st.nis IS NULL OR st.nis = '' OR ? = '')`, [classId, name, nis]);
    row = r[0];
  }
  if (row) {
    await conn.query('UPDATE students SET nis = COALESCE(NULLIF(?, ""), nis), full_name = ?, nickname = COALESCE(NULLIF(?, ""), nickname), gender = COALESCE(?, gender) WHERE id = ?',
      [nis, name, s.nick || '', gender, row.id]);
  } else {
    const [ins] = await conn.query('INSERT INTO students (nis, full_name, nickname, gender) VALUES (?,?,?,?)', [nis || null, name, s.nick || null, gender]);
    row = { id: ins.insertId };
  }
  await conn.query('INSERT IGNORE INTO class_students (class_id, student_id) VALUES (?,?)', [classId, row.id]);
  return row.id;
}

router.post('/:id/students', wrap(async (req, res) => {
  const { cls, manage } = await classAccess(req.user, req.params.id);
  if (!manage) throw forbidden('Hanya wali kelas / admin yang mengelola daftar siswa.');
  const list = Array.isArray(req.body) ? req.body : (req.body.students || [req.body]);
  const ids = await tx(async conn => { const out = []; for (const s of list) { const id = await upsertStudent(conn, cls.id, s); if (id) out.push(id); } return out; });
  audit(req.user.id, 'create', 'student', null, { classId: cls.id, n: ids.length });
  res.json({ ids });
}));

router.put('/:id/students/:sid', wrap(async (req, res) => {
  const { cls, manage } = await classAccess(req.user, req.params.id);
  if (!manage) throw forbidden();
  const { nis, name, nick, gender, roll_no } = req.body || {};
  const inClass = await one('SELECT 1 x FROM class_students WHERE class_id = ? AND student_id = ?', [cls.id, req.params.sid]);
  if (!inClass) throw bad('Siswa tidak ada di kelas ini.');
  const n = X.cleanNis(nis);
  if (n) { const dup = await one('SELECT id FROM students WHERE nis = ? AND id <> ?', [n, req.params.sid]); if (dup) throw bad('NIS ' + n + ' sudah dipakai siswa lain.'); }
  await q('UPDATE students SET nis = ?, full_name = ?, nickname = ?, gender = ? WHERE id = ?', [n || null, name, nick || null, X.normGender(gender), req.params.sid]);
  if (roll_no !== undefined) await q('UPDATE class_students SET roll_no = ? WHERE class_id = ? AND student_id = ?', [roll_no || null, cls.id, req.params.sid]);
  res.json({ ok: true });
}));

router.delete('/:id/students/:sid', wrap(async (req, res) => {
  const { cls, manage } = await classAccess(req.user, req.params.id);
  if (!manage) throw forbidden();
  await q('DELETE FROM class_students WHERE class_id = ? AND student_id = ?', [cls.id, req.params.sid]);
  audit(req.user.id, 'delete', 'class_student', req.params.sid, { classId: cls.id });
  res.json({ ok: true });
}));

/* impor daftar siswa dari Excel: kolom NIS | Nama lengkap | Nickname | L/P */
router.post('/:id/students/import', upload.single('file'), wrap(async (req, res) => {
  const { cls, manage } = await classAccess(req.user, req.params.id);
  if (!manage) throw forbidden();
  if (!req.file) throw bad('Pilih file .xlsx terlebih dahulu.');
  const rows = await X.readStudentSheet(req.file.buffer);
  if (!rows.length) throw bad('Tidak ada baris siswa yang terbaca. Pakai template daftar siswa.');
  const ids = await tx(async conn => { const out = []; for (const s of rows) { const id = await upsertStudent(conn, cls.id, s); if (id) out.push(id); } return out; });
  audit(req.user.id, 'import', 'student', null, { classId: cls.id, n: ids.length });
  res.json({ imported: ids.length });
}));

router.get('/:id/students/template.xlsx', wrap(async (req, res) => {
  const { cls } = await classAccess(req.user, req.params.id);
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Siswa');
  ws.columns = [{ header: 'NIS', key: 'nis', width: 14 }, { header: 'Nama lengkap', key: 'name', width: 36 }, { header: 'Nickname', key: 'nick', width: 16 }, { header: 'L/P', key: 'g', width: 6 }];
  (await RD.classStudents(cls.id)).forEach(s => ws.addRow({ nis: s.nis, name: s.name, nick: s.nick, g: s.gender === 'she' ? 'P' : s.gender === 'he' ? 'L' : '' }));
  ws.getRow(1).font = { bold: true };
  X.send(res, wb, 'Daftar siswa ' + cls.name + '.xlsx');
}));

module.exports = router;
