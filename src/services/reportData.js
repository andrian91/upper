/* Mengubah baris-baris tabel MySQL menjadi objek yang dipahami mesin komentar,
 * dan sebaliknya menyimpan input dari layar penilaian ke tabel. */
'use strict';
const { q, one, tx } = require('../config/db');
const E = require('./comment');

function compRow(c, subs) {
  return { id: c.id, group: c.group_title || '', topic: c.topic || '', ar: c.text_ar || '', en: c.text_en || '', subs: subs || [], studentId: c.student_id || null };
}

/* satu mapel lengkap: pengaturan + competency + template + SED */
async function loadSubject(subjectId) {
  const s = await one('SELECT s.*, c.name AS class_name, c.layout, c.homeroom_name, c.id AS cid FROM subjects s JOIN classes c ON c.id = s.class_id WHERE s.id = ?', [subjectId]);
  if (!s) return null;
  const comps = await q('SELECT * FROM competencies WHERE subject_id = ? ORDER BY student_id IS NOT NULL, student_id, sort_order, id', [subjectId]);
  const ids = comps.map(c => c.id);
  const subs = ids.length ? await q('SELECT * FROM competency_subs WHERE competency_id IN (?) ORDER BY sort_order, id', [ids]) : [];
  const byComp = {};
  subs.forEach(x => { (byComp[x.competency_id] = byComp[x.competency_id] || []).push(x.text); });
  const tpl = await one('SELECT * FROM subject_comment_templates WHERE subject_id = ?', [subjectId]);
  const sed = s.kind === 'sed' ? await one('SELECT * FROM sed_settings WHERE subject_id = ?', [subjectId]) : null;
  const all = comps.map(c => compRow(c, byComp[c.id]));
  return {
    id: s.id, classId: s.class_id, className: s.class_name, layout: s.layout, page: s.page_no, kind: s.kind,
    title: s.title, arTitle: s.ar_title || '', teacher: s.teacher_name || '', teacherUserId: s.teacher_user_id,
    gray: s.gray_text || '', grayAr: s.gray_text_ar || '', style: s.comment_style, ielts: !!s.show_ielts,
    homeroomName: s.homeroom_name || '',
    comps: all.filter(c => !c.studentId),
    studentComps: all.filter(c => c.studentId),
    ctpl: tpl ? { on: !!tpl.is_enabled, A: tpl.level_a || '', B: tpl.level_b || '', C: tpl.level_c || '', D: tpl.level_d || '', kuat: tpl.strong_text || '', lemah: tpl.weak_text || '' } : null,
    sed: sed ? { place: sed.place || '', principal: sed.principal_name || '', date: sed.report_date || '', hadj: sed.hijri_adjust, hijri: sed.hijri_text || '', masehi: sed.masehi_text || '', showProm: !!sed.show_promotion } : null
  };
}

function recFromRow(r, ratingRows, subj, studentId) {
  const rec = { ratings: {}, scores: {}, comment: '', auto: true, x: {}, comps: null, teacher: '' };
  if (r) {
    rec.id = r.id; rec.comment = r.comment || ''; rec.auto = !!r.auto_comment; rec.teacher = r.teacher_override || '';
    rec.x = {
      L: r.ielts_listening, R: r.ielts_reading, W: r.ielts_writing, S: r.ielts_speaking, O: r.ielts_overall,
      sick: r.sick_days, perm: r.permission_days, abs: r.absent_days, prom: r.promotion
    };
  }
  (ratingRows || []).forEach(g => {
    const key = subj.kind === 'tahfizh' ? E.rKey(g.competency_id, g.aspect) : String(g.competency_id);
    if (g.grade) rec.ratings[key] = g.grade;
    if (g.score != null) rec.scores[key] = Number(g.score);
  });
  if (subj.kind === 'tahfizh') {
    const own = subj.studentComps.filter(c => c.studentId === studentId);
    if (own.length) rec.comps = own;
  }
  return rec;
}

/* semua rapor (record) satu mapel, dikelompokkan per student_id */
async function loadRecords(subj, studentIds) {
  const params = [subj.id];
  let extra = '';
  if (studentIds && studentIds.length) { extra = ' AND student_id IN (?)'; params.push(studentIds); }
  const rows = await q('SELECT * FROM report_records WHERE subject_id = ?' + extra, params);
  const recIds = rows.map(r => r.id);
  const rats = recIds.length ? await q('SELECT * FROM ratings WHERE record_id IN (?)', [recIds]) : [];
  const byRec = {};
  rats.forEach(g => { (byRec[g.record_id] = byRec[g.record_id] || []).push(g); });
  const out = {};
  rows.forEach(r => { out[r.student_id] = recFromRow(r, byRec[r.id], subj, r.student_id); });
  return out;
}

async function classStudents(classId) {
  return q(`SELECT st.id, st.nis, st.full_name AS name, st.nickname AS nick, st.gender, cs.roll_no
            FROM class_students cs JOIN students st ON st.id = cs.student_id
            WHERE cs.class_id = ? ORDER BY cs.roll_no IS NULL, cs.roll_no, st.full_name`, [classId]);
}

function engineStudent(st) { return { name: st.name, nick: st.nick || '', gender: st.gender || '' }; }

/* objek yang dikirim ke layar: komentar sudah dihitung */
function present(subj, st, rec) {
  rec = rec || { ratings: {}, scores: {}, comment: '', auto: true, x: {} };
  const comps = E.compsOf(subj, rec);
  const x = Object.assign({}, rec.x || {});
  if (subj.kind === 'english' && (x.O == null || x.O === '')) x.Ocalc = E.ieltsOverall(x);
  return {
    studentId: st.id, ratings: rec.ratings, scores: rec.scores, auto: rec.auto !== false,
    comment: E.commentOf(subj, engineStudent(st), rec),
    autoPreview: E.autoComment(subj, engineStudent(st), rec),
    manualComment: rec.comment || '',
    teacher: rec.teacher || '', x, ownComps: rec.comps || null,
    rated: E.ratedCount(subj, rec), total: comps.length
  };
}

/* ---------- simpan nilai satu siswa ----------
 * body = { ratings:{key:grade|null}, scores:{key:number|null}, auto, comment, teacher, x:{...} }  */
async function saveRecord(subj, studentId, body, userId) {
  return tx(async conn => {
    const [ex] = await conn.query('SELECT id FROM report_records WHERE subject_id = ? AND student_id = ?', [subj.id, studentId]);
    let recId = ex[0] && ex[0].id;
    if (!recId) {
      const [ins] = await conn.query('INSERT INTO report_records (subject_id, student_id, updated_by) VALUES (?,?,?)', [subj.id, studentId, userId]);
      recId = ins.insertId;
    }
    const set = [], val = [];
    const put = (col, v) => { set.push(col + ' = ?'); val.push(v); };
    if (body.auto !== undefined) put('auto_comment', body.auto ? 1 : 0);
    if (body.comment !== undefined) put('comment', String(body.comment || ''));
    if (body.teacher !== undefined) put('teacher_override', String(body.teacher || '') || null);
    const x = body.x || {};
    const num = v => (v === '' || v == null || isNaN(Number(v))) ? null : Number(v);
    const map = { L: 'ielts_listening', R: 'ielts_reading', W: 'ielts_writing', S: 'ielts_speaking', O: 'ielts_overall', sick: 'sick_days', perm: 'permission_days', abs: 'absent_days' };
    Object.keys(map).forEach(k => { if (x[k] !== undefined) put(map[k], num(x[k])); });
    if (x.prom !== undefined) put('promotion', x.prom === 'yes' || x.prom === 'no' ? x.prom : null);
    put('updated_by', userId);
    await conn.query('UPDATE report_records SET ' + set.join(', ') + ' WHERE id = ?', val.concat([recId]));

    const keys = new Set(Object.keys(body.ratings || {}).concat(Object.keys(body.scores || {})));
    for (const key of keys) {
      const [cid, asp] = String(key).split('#');
      const compId = Number(cid), aspect = Number(asp || 0);
      const grade = body.ratings && body.ratings[key] !== undefined ? body.ratings[key] : undefined;
      const score = body.scores && body.scores[key] !== undefined ? body.scores[key] : undefined;
      const g = grade === undefined ? undefined : (E.GRADES.includes(grade) ? grade : null);
      const sc = score === undefined ? undefined : num(score);
      const [cur] = await conn.query('SELECT id, grade, score FROM ratings WHERE record_id = ? AND competency_id = ? AND aspect = ?', [recId, compId, aspect]);
      const ng = g === undefined ? (cur[0] ? cur[0].grade : null) : g;
      const ns = sc === undefined ? (cur[0] ? cur[0].score : null) : sc;
      if (ng == null && ns == null) { if (cur[0]) await conn.query('DELETE FROM ratings WHERE id = ?', [cur[0].id]); continue; }
      await conn.query(`INSERT INTO ratings (record_id, competency_id, aspect, grade, score) VALUES (?,?,?,?,?)
                        ON DUPLICATE KEY UPDATE grade = VALUES(grade), score = VALUES(score)`, [recId, compId, aspect, ng, ns]);
    }
    return recId;
  });
}

/* ---------- simpan pengaturan & competency mapel ---------- */
async function saveSubjectSettings(subjectId, b) {
  const map = { title: 'title', arTitle: 'ar_title', teacher: 'teacher_name', gray: 'gray_text', grayAr: 'gray_text_ar', style: 'comment_style', page: 'page_no', teacherUserId: 'teacher_user_id' };
  const set = [], val = [];
  Object.keys(map).forEach(k => { if (b[k] !== undefined) { set.push(map[k] + ' = ?'); val.push(b[k] === '' ? null : b[k]); } });
  if (b.ielts !== undefined) { set.push('show_ielts = ?'); val.push(b.ielts ? 1 : 0); }
  if (b.kind !== undefined && E.KINDS[b.kind]) { set.push('kind = ?'); val.push(b.kind); }
  if (set.length) await q('UPDATE subjects SET ' + set.join(', ') + ' WHERE id = ?', val.concat([subjectId]));
  if (b.ctpl) {
    const t = b.ctpl;
    await q(`INSERT INTO subject_comment_templates (subject_id, is_enabled, level_a, level_b, level_c, level_d, strong_text, weak_text)
             VALUES (?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE is_enabled=VALUES(is_enabled), level_a=VALUES(level_a), level_b=VALUES(level_b),
             level_c=VALUES(level_c), level_d=VALUES(level_d), strong_text=VALUES(strong_text), weak_text=VALUES(weak_text)`,
      [subjectId, t.on ? 1 : 0, t.A || '', t.B || '', t.C || '', t.D || '', t.kuat || '', t.lemah || '']);
  }
  if (b.sed) {
    const s = b.sed;
    await q(`INSERT INTO sed_settings (subject_id, place, principal_name, report_date, hijri_adjust, hijri_text, masehi_text, show_promotion)
             VALUES (?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE place=VALUES(place), principal_name=VALUES(principal_name), report_date=VALUES(report_date),
             hijri_adjust=VALUES(hijri_adjust), hijri_text=VALUES(hijri_text), masehi_text=VALUES(masehi_text), show_promotion=VALUES(show_promotion)`,
      [subjectId, s.place || null, s.principal || null, s.date || null, Number(s.hadj || 0), s.hijri || null, s.masehi || null, s.showProm === false ? 0 : 1]);
  }
}

/* comps = [{id?, group, topic, ar, en, subs:[]}] — urutan array = urutan C1, C2, ...
 * id yang sama dipertahankan (nilai tidak hilang); yang tidak ada lagi dihapus */
async function saveCompetencies(subjectId, comps, studentId) {
  return tx(async conn => {
    const sid = studentId || null;
    const [old] = await conn.query('SELECT id FROM competencies WHERE subject_id = ? AND student_id <=> ?', [subjectId, sid]);
    const keep = new Set();
    let order = 0;
    for (const c of comps) {
      order++;
      let id = Number(c.id) || 0;
      if (id && old.some(o => o.id === id)) {
        await conn.query('UPDATE competencies SET sort_order=?, group_title=?, topic=?, text_ar=?, text_en=? WHERE id=?',
          [order, c.group || null, c.topic || null, c.ar || null, c.en || null, id]);
        await conn.query('DELETE FROM competency_subs WHERE competency_id = ?', [id]);
      } else {
        const [ins] = await conn.query('INSERT INTO competencies (subject_id, student_id, sort_order, group_title, topic, text_ar, text_en) VALUES (?,?,?,?,?,?,?)',
          [subjectId, sid, order, c.group || null, c.topic || null, c.ar || null, c.en || null]);
        id = ins.insertId;
      }
      keep.add(id);
      const subs = (c.subs || []).map(s => String(s || '').trim()).filter(Boolean);
      for (let i = 0; i < subs.length; i++) await conn.query('INSERT INTO competency_subs (competency_id, sort_order, text) VALUES (?,?,?)', [id, i + 1, subs[i]]);
    }
    const drop = old.map(o => o.id).filter(id => !keep.has(id));
    if (drop.length) await conn.query('DELETE FROM competencies WHERE id IN (?)', [drop]);
    return [...keep];
  });
}

async function getSettings() {
  const rows = await q('SELECT setting_key, setting_value FROM settings');
  const o = {}; rows.forEach(r => { o[r.setting_key] = r.setting_value; });
  return o;
}

module.exports = { loadSubject, loadRecords, classStudents, engineStudent, present, saveRecord, saveSubjectSettings, saveCompetencies, getSettings };
