/* Rapor lengkap (untuk dicetak), leger, cadangan & impor JSON dari aplikasi lama */
'use strict';
const router = require('express').Router();
const multer = require('multer');
const { q, one } = require('../config/db');
const { wrap, bad, forbidden } = require('../utils/http');
const { classAccess } = require('../middleware/auth');
const { audit } = require('../utils/audit');
const RD = require('../services/reportData');
const E = require('../services/comment');
const X = require('../services/excel');
const P = require('../services/presets');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 30 * 1024 * 1024 } });

async function classBundle(classId) {
  const ids = await q('SELECT id FROM subjects WHERE class_id = ? ORDER BY page_no IS NULL, page_no, id', [classId]);
  const subjects = [], recs = {};
  for (const r of ids) { const s = await RD.loadSubject(r.id); subjects.push(s); recs[s.id] = await RD.loadRecords(s); }
  return { subjects, recs };
}

/* data rapor lengkap siswa: semua halaman, komentar sudah jadi (dipakai halaman cetak) */
router.get('/class/:id/student/:sid', wrap(async (req, res) => {
  const { cls, manage } = await classAccess(req.user, req.params.id);
  const st = (await RD.classStudents(cls.id)).find(s => s.id === Number(req.params.sid));
  if (!st) throw bad('Siswa tidak ada di kelas ini.');
  const settings = await RD.getSettings();
  const { subjects, recs } = await classBundle(cls.id);
  const visible = manage ? subjects : subjects.filter(s => s.teacherUserId === req.user.id);
  const pages = visible.map(s => {
    const rec = recs[s.id][st.id];
    return { subject: s, record: RD.present(s, st, rec), comps: E.compsOf(s, rec || {}) };
  });
  res.json({ cls, student: st, settings, total: P.PAGE_TOTAL[cls.layout], pages, ARG: E.ARG, ASP: E.TAHFIZH_ASP });
}));

router.get('/class/:id/leger.xlsx', wrap(async (req, res) => {
  const { cls, manage } = await classAccess(req.user, req.params.id);
  if (!manage) throw forbidden('Leger hanya untuk wali kelas / admin.');
  const students = await RD.classStudents(cls.id);
  const { subjects, recs } = await classBundle(cls.id);
  const sed = subjects.find(s => s.kind === 'sed');
  const wb = await X.legerWorkbook(cls, students, subjects.filter(s => s.kind !== 'sed'), recs, sed);
  audit(req.user.id, 'export', 'leger', cls.id);
  X.send(res, wb, 'Leger kelas ' + cls.name + '.xlsx');
}));

/* cadangan JSON satu kelas (format sama dengan aplikasi lama, jadi bisa dibuka lagi) */
router.get('/class/:id/backup.json', wrap(async (req, res) => {
  const { cls, manage } = await classAccess(req.user, req.params.id);
  if (!manage) throw forbidden();
  const students = await RD.classStudents(cls.id);
  const { subjects, recs } = await classBundle(cls.id);
  const settings = await RD.getSettings();
  const state = {
    v: 3, grade: cls.layout, cls: { name: cls.name, wali: cls.homeroom_name || '' },
    foot: { doc: settings.footer_doc_no || '', issued: settings.footer_issued || '', rev: settings.footer_revision || '' },
    students: students.map(s => ({ id: 's' + s.id, nis: s.nis || '', name: s.name, nick: s.nick || '', gender: s.gender || '' })),
    subjects: subjects.map(s => {
      const rmap = {};
      Object.keys(recs[s.id]).forEach(sid => {
        const r = recs[s.id][sid];
        rmap['s' + sid] = { ratings: r.ratings, scores: r.scores, comment: r.comment, auto: r.auto, x: r.x, comps: r.comps || undefined, teacher: r.teacher || undefined };
      });
      return { id: 'db' + s.id, kind: s.kind, title: s.title, arTitle: s.arTitle, teacher: s.teacher, page: s.page ? String(s.page) : 'auto', gray: s.gray, grayAr: s.grayAr,
        style: s.style, ielts: s.ielts, sed: s.sed || {}, ctpl: s.ctpl || undefined, comps: s.comps.map(c => ({ id: c.id, group: c.group, topic: c.topic, subs: c.subs, ar: c.ar, en: c.en })), recs: rmap };
    })
  };
  res.setHeader('Content-Disposition', 'attachment; filename="Rapor ' + cls.name + '.json"');
  res.json({ state });
}));

/* ---------- impor file .json dari aplikasi artifact lama ----------
 * Siswa dicocokkan lewat NIS (atau nama). Mapel dicocokkan lewat nomor halaman, lalu judul.
 * Competency mapel DIGANTI isi file; nilai & komentar ikut dipindahkan. */
router.post('/class/:id/import-json', upload.single('file'), wrap(async (req, res) => {
  const { cls, manage } = await classAccess(req.user, req.params.id);
  if (!manage) throw forbidden('Impor JSON hanya untuk wali kelas / admin.');
  if (!req.file) throw bad('Pilih file .json.');
  let d;
  try { d = JSON.parse(req.file.buffer.toString('utf8')); } catch (e) { throw bad('File bukan JSON yang valid.'); }
  const st = d.state || d;
  if (!Array.isArray(st.students) || !Array.isArray(st.subjects)) throw bad('Format tidak dikenali. Pakai file dari tombol “Simpan data (.json)”.');
  const onlyPages = Array.isArray(req.body.pages) ? req.body.pages.map(Number) : null;

  /* 1. siswa */
  const sidMap = {};
  for (const s of st.students) {
    if (!String(s.name || '').trim()) continue;
    const nis = X.cleanNis(s.nis);
    let row = nis ? await one('SELECT id FROM students WHERE nis = ?', [nis]) : null;
    if (!row) row = await one('SELECT st.id FROM students st JOIN class_students cs ON cs.student_id = st.id WHERE cs.class_id = ? AND st.full_name = ?', [cls.id, s.name.trim()]);
    if (row) await q('UPDATE students SET full_name = ?, nickname = COALESCE(NULLIF(?, ""), nickname), gender = COALESCE(?, gender), nis = COALESCE(NULLIF(?, ""), nis) WHERE id = ?', [s.name.trim(), s.nick || '', X.normGender(s.gender), nis, row.id]);
    else { const r = await q('INSERT INTO students (nis, full_name, nickname, gender) VALUES (?,?,?,?)', [nis || null, s.name.trim(), s.nick || null, X.normGender(s.gender)]); row = { id: r.insertId }; }
    await q('INSERT IGNORE INTO class_students (class_id, student_id) VALUES (?,?)', [cls.id, row.id]);
    sidMap[s.id] = row.id;
  }
  if (st.cls && st.cls.wali && !cls.homeroom_name) await q('UPDATE classes SET homeroom_name = ? WHERE id = ?', [st.cls.wali, cls.id]);

  /* 2. mapel */
  const report = [];
  for (const sj of st.subjects) {
    const kind = E.KINDS[sj.kind] ? sj.kind : 'general';
    const page = sj.page && sj.page !== 'auto' ? Number(sj.page) : null;
    if (onlyPages && page && !onlyPages.includes(page)) continue;
    let target = page ? await one('SELECT id FROM subjects WHERE class_id = ? AND page_no = ?', [cls.id, page]) : null;
    if (!target) target = await one('SELECT id FROM subjects WHERE class_id = ? AND UPPER(title) = UPPER(?)', [cls.id, sj.title || '']);
    if (!target) {
      const r = await q('INSERT INTO subjects (class_id, page_no, kind, title) VALUES (?,?,?,?)', [cls.id, page, kind, (sj.title || 'MAPEL').toUpperCase()]);
      target = { id: r.insertId };
    }
    await RD.saveSubjectSettings(target.id, {
      kind, title: sj.title || undefined, arTitle: sj.arTitle || '', teacher: sj.teacher || '', gray: sj.gray || '', grayAr: sj.grayAr || '',
      style: sj.style === 'topic' ? 'topic' : 'verb', ielts: !!sj.ielts, ctpl: sj.ctpl || undefined,
      sed: kind === 'sed' && sj.sed ? sj.sed : undefined
    });
    /* competency: id lama -> id baru (urutan sama) */
    const comps = (sj.comps || []).map(c => ({ group: c.group, topic: c.topic != null ? c.topic : c.text, ar: c.ar, en: c.en, subs: c.subs || [] }));
    const newIds = await RD.saveCompetencies(target.id, comps.map(c => Object.assign(c, { id: 0 })));
    const cmap = {}; (sj.comps || []).forEach((c, i) => { cmap[c.id] = newIds[i]; });
    const subj = await RD.loadSubject(target.id);
    let n = 0;
    for (const oldSid of Object.keys(sj.recs || {})) {
      const sid = sidMap[oldSid]; if (!sid) continue;
      const r = sj.recs[oldSid] || {};
      /* surah khusus siswa (Tahfizh) */
      if (kind === 'tahfizh' && Array.isArray(r.comps) && r.comps.length) {
        const own = await RD.saveCompetencies(target.id, r.comps.map(c => ({ id: 0, ar: c.ar, en: c.en, group: c.group })), sid);
        r.comps.forEach((c, i) => { cmap[c.id] = own[i]; });
      }
      const conv = o => { const out = {}; Object.keys(o || {}).forEach(k => { const [cid, a] = k.split('#'); const nid = cmap[cid]; if (nid) out[a != null ? nid + '#' + a : String(nid)] = o[k]; }); return out; };
      await RD.saveRecord(subj, sid, { ratings: conv(r.ratings), scores: conv(r.scores), auto: r.auto !== false, comment: r.comment || '', teacher: r.teacher || '', x: r.x || {} }, req.user.id);
      n++;
    }
    report.push({ title: sj.title, page, records: n });
  }
  audit(req.user.id, 'import', 'json', cls.id, { subjects: report.length });
  res.json({ students: Object.keys(sidMap).length, subjects: report });
}));

module.exports = router;
