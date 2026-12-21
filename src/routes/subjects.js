/* Mapel: pengaturan, competency, penilaian per siswa, Excel, template komentar */
'use strict';
const router = require('express').Router();
const multer = require('multer');
const { q, one } = require('../config/db');
const { wrap, bad, forbidden } = require('../utils/http');
const { subjectAccess, classAccess } = require('../middleware/auth');
const { audit } = require('../utils/audit');
const RD = require('../services/reportData');
const E = require('../services/comment');
const X = require('../services/excel');
const P = require('../services/presets');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: (Number(process.env.UPLOAD_MAX_MB) || 10) * 1024 * 1024 } });

async function thresholds() {
  const s = await RD.getSettings();
  return { a: Number(s.grade_a_min) || 93, b: Number(s.grade_b_min) || 84, c: Number(s.grade_c_min) || 75 };
}

/* detail mapel + daftar siswa + ringkasan nilai tiap siswa */
router.get('/:id', wrap(async (req, res) => {
  const { edit } = await subjectAccess(req.user, req.params.id);
  const subj = await RD.loadSubject(req.params.id);
  const students = await RD.classStudents(subj.classId);
  const recs = await RD.loadRecords(subj);
  res.json({
    subject: subj, edit, kinds: E.KINDS, tags: E.CT_TAGS, sample: P.ctSample(subj.kind),
    students: students.map(st => Object.assign({}, st, { progress: RD.present(subj, st, recs[st.id]) }))
  });
}));

router.put('/:id', wrap(async (req, res) => {
  await subjectAccess(req.user, req.params.id, true);
  const b = req.body || {};
  if (b.teacherUserId !== undefined && req.user.role === 'guru') delete b.teacherUserId; // guru tidak memindahkan mapel
  await RD.saveSubjectSettings(req.params.id, b);
  audit(req.user.id, 'update', 'subject', req.params.id);
  res.json({ subject: await RD.loadSubject(req.params.id) });
}));

router.delete('/:id', wrap(async (req, res) => {
  const { subject } = await subjectAccess(req.user, req.params.id, true);
  const { manage } = await classAccess(req.user, subject.class_id);
  if (!manage) throw forbidden('Hanya wali kelas / admin yang boleh menghapus mapel.');
  await q('DELETE FROM subjects WHERE id = ?', [subject.id]);
  audit(req.user.id, 'delete', 'subject', subject.id, { title: subject.title });
  res.json({ ok: true });
}));

/* simpan daftar competency (urutan = C1, C2, ...); ?student=ID untuk surah khusus siswa (Tahfizh) */
router.put('/:id/competencies', wrap(async (req, res) => {
  await subjectAccess(req.user, req.params.id, true);
  const comps = Array.isArray(req.body) ? req.body : req.body.comps;
  if (!Array.isArray(comps)) throw bad('Format competency tidak valid.');
  await RD.saveCompetencies(req.params.id, comps, req.query.student ? Number(req.query.student) : null);
  res.json({ subject: await RD.loadSubject(req.params.id) });
}));

/* salin competency / template ke mapel bernama sama di kelas lain tingkat yang sama */
router.post('/:id/copy', wrap(async (req, res) => {
  await subjectAccess(req.user, req.params.id, true);
  const src = await RD.loadSubject(req.params.id);
  const { what, targets } = req.body || {};
  if (!['comps', 'ctpl'].includes(what) || !Array.isArray(targets)) throw bad('Permintaan tidak valid.');
  let n = 0;
  for (const tid of targets) {
    const t = await one('SELECT s.id FROM subjects s JOIN classes c ON c.id = s.class_id JOIN classes c0 ON c0.id = ? WHERE s.id = ? AND c.level = c0.level AND UPPER(s.title) = UPPER(?)', [src.classId, tid, src.title]);
    if (!t) continue;
    await subjectAccess(req.user, t.id, true);
    if (what === 'ctpl') await RD.saveSubjectSettings(t.id, { ctpl: src.ctpl || { on: false } });
    else {
      const dst = await RD.loadSubject(t.id);
      await RD.saveCompetencies(t.id, src.comps.map((c, i) => Object.assign({}, c, { id: dst.comps[i] ? dst.comps[i].id : 0 })));
    }
    n++;
  }
  res.json({ copied: n });
}));

router.get('/:id/copy-targets', wrap(async (req, res) => {
  await subjectAccess(req.user, req.params.id);
  const rows = await q(`SELECT s.id, c.name AS class_name, s.title FROM subjects s JOIN classes c ON c.id = s.class_id
      JOIN subjects s0 ON s0.id = ? JOIN classes c0 ON c0.id = s0.class_id
      WHERE c.academic_year_id = c0.academic_year_id AND c.level = c0.level AND c.id <> c0.id AND UPPER(s.title) = UPPER(s0.title) ORDER BY c.code`, [req.params.id]);
  res.json(rows);
}));

/* ---------- penilaian satu siswa ---------- */
router.get('/:id/records/:sid', wrap(async (req, res) => {
  await subjectAccess(req.user, req.params.id);
  const subj = await RD.loadSubject(req.params.id);
  const st = (await RD.classStudents(subj.classId)).find(s => s.id === Number(req.params.sid));
  if (!st) throw bad('Siswa tidak ada di kelas ini.');
  const recs = await RD.loadRecords(subj, [st.id]);
  res.json(RD.present(subj, st, recs[st.id]));
}));

router.put('/:id/records/:sid', wrap(async (req, res) => {
  await subjectAccess(req.user, req.params.id, true);
  const subj = await RD.loadSubject(req.params.id);
  const st = (await RD.classStudents(subj.classId)).find(s => s.id === Number(req.params.sid));
  if (!st) throw bad('Siswa tidak ada di kelas ini.');
  await RD.saveRecord(subj, st.id, req.body || {}, req.user.id);
  const recs = await RD.loadRecords(subj, [st.id]);
  res.json(RD.present(subj, st, recs[st.id]));
}));

/* isi semua competency seorang siswa dengan satu predikat */
router.post('/:id/records/:sid/fill', wrap(async (req, res) => {
  await subjectAccess(req.user, req.params.id, true);
  const subj = await RD.loadSubject(req.params.id);
  const grade = req.body && req.body.grade;
  const recs = await RD.loadRecords(subj, [Number(req.params.sid)]);
  const comps = E.compsOf(subj, recs[req.params.sid]);
  const ratings = {};
  comps.forEach(c => { (subj.kind === 'tahfizh' ? [0, 1, 2] : [null]).forEach(k => { ratings[E.rKey(c.id, k)] = E.GRADES.includes(grade) ? grade : null; }); });
  await RD.saveRecord(subj, Number(req.params.sid), { ratings, scores: grade ? {} : Object.fromEntries(Object.keys(ratings).map(k => [k, null])) }, req.user.id);
  const st = (await RD.classStudents(subj.classId)).find(s => s.id === Number(req.params.sid));
  res.json(RD.present(subj, st, (await RD.loadRecords(subj, [st.id]))[st.id]));
}));

/* terapkan template: semua komentar kembali otomatis */
router.post('/:id/reset-comments', wrap(async (req, res) => {
  await subjectAccess(req.user, req.params.id, true);
  const r = await q('UPDATE report_records SET auto_comment = 1 WHERE subject_id = ?', [req.params.id]);
  res.json({ changed: r.affectedRows });
}));

/* ---------- Excel per mapel ---------- */
router.get('/:id/excel', wrap(async (req, res) => {
  await subjectAccess(req.user, req.params.id);
  const subj = await RD.loadSubject(req.params.id);
  const students = await RD.classStudents(subj.classId);
  const wb = await X.subjectWorkbook(subj, students, await RD.loadRecords(subj));
  X.send(res, wb, 'Nilai ' + subj.title + ' ' + subj.className + '.xlsx');
}));

router.post('/:id/excel', upload.single('file'), wrap(async (req, res) => {
  await subjectAccess(req.user, req.params.id, true);
  if (!req.file) throw bad('Pilih file .xlsx terlebih dahulu.');
  const subj = await RD.loadSubject(req.params.id);
  const students = await RD.classStudents(subj.classId);
  let rows;
  try { rows = await X.readSubjectScores(req.file.buffer, subj, await thresholds()); } catch (e) { throw bad(e.message); }
  let ok = 0; const missing = [];
  for (const r of rows) {
    const nis = X.cleanNis(r.nis), nm = X.normName(r.name);
    const st = (nis && students.find(s => X.cleanNis(s.nis) === nis)) || students.find(s => X.normName(s.name) === nm);
    if (!st) { missing.push(r.name || r.nis); continue; }
    await RD.saveRecord(subj, st.id, { ratings: r.ratings, scores: r.scores }, req.user.id);
    ok++;
  }
  audit(req.user.id, 'import', 'scores', subj.id, { ok, missing: missing.length });
  res.json({ imported: ok, missing });
}));

module.exports = router;
