/* Excel: template/impor nilai per mapel, impor daftar siswa, leger kelas */
'use strict';
const ExcelJS = require('exceljs');
const E = require('./comment');

function cleanNis(v) { return String(v == null ? '' : v).replace(/\s+/g, '').replace(/\.0+$/, '').trim(); }
function normGender(v) {
  const s = String(v || '').trim().toLowerCase();
  if (['p', 'pr', 'perempuan', 'she', 'f', 'female', 'siswi'].includes(s)) return 'she';
  if (['l', 'lk', 'laki-laki', 'laki', 'he', 'm', 'male', 'siswa'].includes(s)) return 'he';
  return null;
}
function cellText(c) {
  const v = c && c.value;
  if (v == null) return '';
  if (typeof v === 'object') { if (v.richText) return v.richText.map(r => r.text).join(''); if (v.result != null) return String(v.result); if (v.text) return String(v.text); }
  return String(v).trim();
}
function normName(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }

async function send(res, wb, filename) {
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename*=UTF-8\'\'' + encodeURIComponent(filename));
  await wb.xlsx.write(res);
  res.end();
}

/* baris pertama berisi "NIS" & "Nama" (urutan bebas) */
async function readStudentSheet(buf) {
  const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buf);
  const ws = wb.worksheets[0]; if (!ws) return [];
  let head = null, col = {};
  ws.eachRow((row, rn) => {
    if (head) return;
    const vals = []; row.eachCell((c, i) => { vals[i] = cellText(c).toLowerCase(); });
    const find = re => vals.findIndex(v => v && re.test(v));
    if (find(/nama|name/) > 0) { head = rn; col = { nis: find(/^nis|induk/), name: find(/nama|name/), nick: find(/nick|panggil/), g: find(/^l\/p|gender|jenis|sex/) }; }
  });
  if (!head) return [];
  const out = [];
  ws.eachRow((row, rn) => {
    if (rn <= head) return;
    const g = i => i > 0 ? cellText(row.getCell(i)) : '';
    const name = g(col.name);
    if (name) out.push({ nis: cleanNis(g(col.nis)), name, nick: g(col.nick), gender: g(col.g) });
  });
  return out;
}

/* kolom nilai sebuah mapel: [{key, label}] — Tahfizh 3 kolom per surah */
function scoreColumns(subj) {
  const cols = [];
  subj.comps.forEach((c, i) => {
    if (subj.kind === 'tahfizh') E.TAHFIZH_ASP.forEach((a, k) => cols.push({ key: E.rKey(c.id, k), label: 'C' + (i + 1) + ' ' + a[1], comp: c }));
    else cols.push({ key: String(c.id), label: 'C' + (i + 1), comp: c });
  });
  return cols;
}

async function subjectWorkbook(subj, students, recs) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Nilai');
  const cols = scoreColumns(subj);
  ws.addRow(['NIS', 'Nama', 'Nickname', 'L/P'].concat(cols.map(c => c.label)));
  ws.getRow(1).font = { bold: true };
  students.forEach(st => {
    const r = recs[st.id] || { ratings: {}, scores: {} };
    ws.addRow([st.nis || '', st.name, st.nick || '', st.gender === 'she' ? 'P' : st.gender === 'he' ? 'L' : '']
      .concat(cols.map(c => r.scores[c.key] != null ? r.scores[c.key] : (r.ratings[c.key] || ''))));
  });
  ws.columns.forEach((c, i) => { c.width = i === 1 ? 34 : i < 4 ? 12 : 10; });
  const lg = wb.addWorksheet('Competencies');
  lg.addRow(['Cara mengisi: di sheet "Nilai", isi angka 0–100 (otomatis jadi A/B/C/D) atau huruf A / B / C / D / NA. Jangan ubah baris judul.']);
  lg.addRow([]);
  lg.addRow(['Kode', 'Bagian', 'Competency / Topic', 'Arab', 'English / Sub topic']).font = { bold: true };
  subj.comps.forEach((c, i) => lg.addRow(['C' + (i + 1), c.group || '', c.topic || '', c.ar || '', (c.en || '') + (c.subs && c.subs.length ? ' ' + c.subs.join(' | ') : '')]));
  lg.columns.forEach((c, i) => { c.width = i === 0 ? 8 : 45; });
  return wb;
}

/* baca nilai: hasil [{nis, name, ratings:{key:grade}, scores:{key:num}}] */
async function readSubjectScores(buf, subj, th) {
  const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buf);
  const ws = wb.getWorksheet('Nilai') || wb.worksheets[0];
  const cols = scoreColumns(subj);
  const head = {}; let nisC = 0, nameC = 0;
  ws.getRow(1).eachCell((c, i) => {
    const t = cellText(c).trim(), lt = t.toLowerCase();
    if (/^nis/.test(lt)) nisC = i; else if (/^nama|^name/.test(lt)) nameC = i;
    const m = cols.find(x => x.label.toLowerCase() === lt || (subj.kind !== 'tahfizh' && /^p\d+$/i.test(t) && 'c' + t.slice(1) === x.label.toLowerCase()));
    if (m) head[i] = m.key;
  });
  if (!nameC && !nisC) throw new Error('Kolom NIS / Nama tidak ditemukan di baris pertama.');
  const out = [];
  ws.eachRow((row, rn) => {
    if (rn === 1) return;
    const name = nameC ? cellText(row.getCell(nameC)) : '', nis = nisC ? cleanNis(cellText(row.getCell(nisC))) : '';
    if (!name && !nis) return;
    const rec = { nis, name, ratings: {}, scores: {} };
    Object.keys(head).forEach(i => {
      const v = cellText(row.getCell(Number(i))).toUpperCase();
      if (!v) return;
      const key = head[i];
      if (E.GRADES.includes(v)) rec.ratings[key] = v;
      else if (!isNaN(Number(v.replace(',', '.')))) { const n = Number(v.replace(',', '.')); rec.scores[key] = n; rec.ratings[key] = E.gradeFromScore(n, th); }
    });
    out.push(rec);
  });
  return out;
}

/* leger wali kelas: sheet Leger (rata-rata & predikat per mapel) + Detail */
async function legerWorkbook(cls, students, subjects, recsBySubj, sedSubj) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Leger');
  const head = ['No', 'NIS', 'Nama'];
  subjects.forEach(s => head.push(s.title + ' (nilai)', s.title + ' (predikat)'));
  head.push('Rata-rata', 'Sakit', 'Izin', 'Alpa', 'Naik kelas');
  ws.addRow(['LEGER KELAS ' + cls.name]).font = { bold: true, size: 14 };
  ws.addRow([]);
  ws.addRow(head).font = { bold: true };
  students.forEach((st, i) => {
    const row = [i + 1, st.nis || '', st.name], all = [];
    subjects.forEach(s => {
      const sm = E.subjectSummary(s, recsBySubj[s.id][st.id]);
      const val = sm ? (sm.avgScore != null ? Math.round(sm.avgScore * 10) / 10 : Math.round(sm.avgPts * 100) / 100) : '';
      if (sm && sm.avgScore != null) all.push(sm.avgScore);
      row.push(val, sm ? sm.grade : '');
    });
    const sr = sedSubj ? (recsBySubj[sedSubj.id] || {})[st.id] : null, x = (sr && sr.x) || {};
    row.push(all.length ? Math.round(all.reduce((a, b) => a + b, 0) / all.length * 10) / 10 : '', x.sick == null ? '' : x.sick, x.perm == null ? '' : x.perm, x.abs == null ? '' : x.abs,
      x.prom === 'yes' ? 'Naik' : x.prom === 'no' ? 'Tidak naik' : '');
    ws.addRow(row);
  });
  ws.columns.forEach((c, i) => { c.width = i === 2 ? 32 : i < 2 ? 12 : 11; });
  ws.views = [{ state: 'frozen', xSplit: 3, ySplit: 3 }];

  const d = wb.addWorksheet('Detail');
  d.addRow(['Mapel', 'Kode', 'Competency', 'NIS', 'Nama', 'Predikat', 'Nilai']).font = { bold: true };
  subjects.forEach(s => {
    const cols = scoreColumns(s);
    students.forEach(st => {
      const r = recsBySubj[s.id][st.id]; if (!r) return;
      cols.forEach(c => {
        if (!r.ratings[c.key] && r.scores[c.key] == null) return;
        d.addRow([s.title, c.label, E.compTopic(c.comp) || c.comp.en || c.comp.ar, st.nis || '', st.name, r.ratings[c.key] || '', r.scores[c.key] == null ? '' : r.scores[c.key]]);
      });
    });
  });
  d.columns.forEach((c, i) => { c.width = i === 2 ? 50 : i === 4 ? 30 : 14; });
  return wb;
}

module.exports = { cleanNis, normGender, normName, cellText, send, readStudentSheet, scoreColumns, subjectWorkbook, readSubjectScores, legerWorkbook };
