/* Membuat kelas & mapel awal (halaman rapor) beserta competency contoh */
'use strict';
const { q, one } = require('../config/db');
const P = require('./presets');
const { saveCompetencies } = require('./reportData');

async function seedClassSubjects(classId) {
  const c = await one('SELECT * FROM classes WHERE id = ?', [classId]);
  if (!c) return 0;
  const list = P.CLASS_MAPEL[c.code];
  if (!list) return 0;
  const settings = {};
  (await q('SELECT setting_key, setting_value FROM settings')).forEach(r => { settings[r.setting_key] = r.setting_value; });
  let added = 0;
  for (let i = 0; i < list.length; i++) {
    const page = i + 1;
    if (await one('SELECT id FROM subjects WHERE class_id = ? AND page_no = ?', [classId, page])) continue;
    const title = list[i], kind = P.kindOfTitle(title);
    const r = await q('INSERT INTO subjects (class_id, page_no, kind, title, ar_title, show_ielts, comment_style) VALUES (?,?,?,?,?,?,?)',
      [classId, page, kind, title, P.AR_TITLE[kind] || null, kind === 'english' ? 1 : 0, 'verb']);
    await saveCompetencies(r.insertId, P.presetComps(kind));
    if (kind === 'sed') {
      await q('INSERT INTO sed_settings (subject_id, place, principal_name, hijri_adjust, show_promotion) VALUES (?,?,?,1,1)',
        [r.insertId, settings.report_place || 'Tangerang', settings.principal_name || null]);
    }
    added++;
  }
  return added;
}

async function seedYear(yearId) {
  let n = 0;
  for (const c of P.CLASSES) {
    let row = await one('SELECT id FROM classes WHERE academic_year_id = ? AND code = ?', [yearId, c.code]);
    if (!row) {
      const r = await q('INSERT INTO classes (academic_year_id, code, name, level, layout) VALUES (?,?,?,?,?)', [yearId, c.code, c.name, c.level, c.layout]);
      row = { id: r.insertId };
    }
    n += await seedClassSubjects(row.id);
  }
  return n;
}

module.exports = { seedClassSubjects, seedYear };
