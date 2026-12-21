/* =====================================================================
 * DATA DUMMY untuk uji coba (regen.syafana.sch.id) — sesuai isi
 * "2627 SYAFANA REPORT GENERATOR".
 *
 *   npm run db:dummy                          semua kelas, 12 siswa/kelas
 *   npm run db:dummy -- --students=20         jumlah siswa per kelas
 *   npm run db:dummy -- --classes=10-1,11A1   hanya kelas tertentu
 *   npm run db:dummy -- --reset               HAPUS semua data dummy saja
 *
 * Penanda data dummy (supaya bisa dihapus bersih):
 *   - siswa dummy  : NIS diawali "9"  (mis. 9010001)
 *   - akun dummy   : email berakhiran @dummy.syafana.sch.id
 * PERINGATAN: competency mapel di kelas yang diisi DIGANTI dengan contoh
 * dari artifact (nilai lama mapel itu ikut terhapus). Pakai di database uji.
 * ===================================================================== */
'use strict';
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { q, one, pool } = require('../src/config/db');
const RD = require('../src/services/reportData');
const P = require('../src/services/presets');
const D = require('../src/services/dummyData');
const { seedYear } = require('../src/services/seeder');

const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k)); return a ? (a.split('=')[1] || true) : null; };
const N_STUDENTS = Math.max(1, Math.min(40, Number(arg('students')) || 12));
const ONLY = arg('classes') ? String(arg('classes')).split(',').map(s => s.trim()) : null;
const PASSWORD = process.env.DUMMY_PASSWORD || 'guru12345';
const MAIL = '@dummy.syafana.sch.id';

/* acak tetapi selalu sama setiap dijalankan (seeded) */
let seed = 20262027;
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const pick = a => a[Math.floor(rnd() * a.length)];
const between = (a, b, step) => { const n = Math.round((a + rnd() * (b - a)) / step) * step; return Math.round(n * 10) / 10; };

/* profil siswa: peluang predikat [A, B, C, D] */
const PROFILES = [[0.70, 0.25, 0.05, 0], [0.35, 0.50, 0.15, 0], [0.15, 0.45, 0.35, 0.05], [0.05, 0.30, 0.45, 0.20]];
function grade(profile) { const r = rnd(); let acc = 0; for (let i = 0; i < 4; i++) { acc += profile[i]; if (r < acc) return 'ABCD'[i]; } return 'C'; }
const SCORE_RANGE = { A: [93, 99], B: [84, 92], C: [75, 83], D: [62, 74] };

/* tanggal rapor -> teks Masehi & Hijriah (sama seperti aplikasi) */
const HM = ['Muharram', 'Safar', 'Rabi’ul Awwal', 'Rabi’ul Akhir', 'Jumadil Awwal', 'Jumadil Akhir', 'Rajab', 'Sya’ban', 'Ramadhan', 'Syawal', 'Dzulqa’dah', 'Dzulhijjah'];
const GM = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ord = n => { const v = n % 100; return n + (v >= 11 && v <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'); };
function sedDates(iso, adj) {
  const [y, mo, d] = iso.split('-').map(Number), out = { masehi: GM[mo - 1] + ' ' + ord(d) + ', ' + y + ' M', hijri: '' };
  try {
    const p = {};
    new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' })
      .formatToParts(new Date(Date.UTC(y, mo - 1, d, 12) + adj * 864e5)).forEach(x => { p[x.type] = x.value; });
    out.hijri = HM[parseInt(p.month, 10) - 1] + ' ' + ord(parseInt(p.day, 10)) + ', ' + parseInt(p.year, 10) + ' H';
  } catch (e) { /* Node tanpa ICU penuh */ }
  return out;
}

async function reset() {
  const s = await q("DELETE FROM students WHERE nis LIKE '9%'");
  const u = await q('DELETE FROM users WHERE email LIKE ?', ['%' + MAIL]);
  await q("UPDATE classes SET homeroom_name = NULL WHERE homeroom_user_id IS NULL AND homeroom_name IS NOT NULL");
  await q("UPDATE subjects SET teacher_name = NULL WHERE teacher_user_id IS NULL AND teacher_name IS NOT NULL");
  console.log('✓ dihapus: ' + s.affectedRows + ' siswa dummy, ' + u.affectedRows + ' akun dummy (beserta nilainya)');
}

async function upsertUser(username, fullName, role, hash) {
  const ex = await one('SELECT id FROM users WHERE username = ?', [username]);
  if (ex) { await q('UPDATE users SET full_name = ?, role = ?, is_active = 1 WHERE id = ?', [fullName, role, ex.id]); return ex.id; }
  const r = await q('INSERT INTO users (username, full_name, email, role, password_hash) VALUES (?,?,?,?,?)', [username, fullName, username + MAIL, role, hash]);
  return r.insertId;
}

async function main() {
  if (arg('reset')) { await reset(); return; }

  /* tahun ajaran aktif + kelas (dibuat bila belum ada) */
  let year = await one('SELECT * FROM academic_years WHERE is_active = 1 LIMIT 1');
  if (!year) {
    const r = await q('INSERT INTO academic_years (name, semester, is_active) VALUES (?,?,1)', [process.env.ACADEMIC_YEAR || '2026/2027', Number(process.env.SEMESTER || 1)]);
    year = { id: r.insertId, name: process.env.ACADEMIC_YEAR || '2026/2027' };
  }
  await seedYear(year.id);
  const settings = await RD.getSettings();
  const dates = sedDates('2026-12-18', 1);

  /* akun guru & wali kelas dummy */
  const hash = await bcrypt.hash(PASSWORD, 10);
  const teacherId = {};
  for (const title of Object.keys(D.TEACHERS)) { const [u, n] = D.TEACHERS[title]; teacherId[title] = await upsertUser(u, n, 'guru', hash); }

  const classes = (await q('SELECT * FROM classes WHERE academic_year_id = ? ORDER BY level, code', [year.id]))
    .filter(c => !ONLY || ONLY.includes(c.code) || ONLY.includes(c.name));
  let nStu = 0, nRat = 0;

  for (let ci = 0; ci < classes.length; ci++) {
    const cls = classes[ci];
    const [wu, wn] = D.HOMEROOMS[cls.code] || ['wali.' + cls.code.toLowerCase(), 'Wali Kelas ' + cls.name];
    const waliId = await upsertUser(wu, wn, 'wali', hash);
    await q('UPDATE classes SET homeroom_user_id = ?, homeroom_name = ? WHERE id = ?', [waliId, wn, cls.id]);

    /* siswa: NIS 9 + kode kelas 2 digit + urut 3 digit */
    const students = [];
    for (let i = 0; i < N_STUDENTS; i++) {
      const girl = i % 2 === 0, list = girl ? D.GIRLS : D.BOYS;
      const name = list[(ci * 7 + Math.floor(i / 2)) % list.length];
      const nick = name.split(' ')[name.startsWith('Muhammad') || name.startsWith('Ahmad') ? 1 : 0];
      const nis = '9' + String(ci + 1).padStart(2, '0') + String(i + 1).padStart(3, '0');
      let st = await one('SELECT id FROM students WHERE nis = ?', [nis]);
      if (st) await q('UPDATE students SET full_name = ?, nickname = ?, gender = ? WHERE id = ?', [name, nick, girl ? 'she' : 'he', st.id]);
      else st = { id: (await q('INSERT INTO students (nis, full_name, nickname, gender) VALUES (?,?,?,?)', [nis, name, nick, girl ? 'she' : 'he'])).insertId };
      await q('INSERT INTO class_students (class_id, student_id, roll_no) VALUES (?,?,?) ON DUPLICATE KEY UPDATE roll_no = VALUES(roll_no)', [cls.id, st.id, i + 1]);
      students.push({ id: st.id, i, profile: PROFILES[(i + ci) % PROFILES.length] });
    }
    nStu += students.length;
    const ids = students.map(s => s.id);

    /* mapel */
    const subjects = await q('SELECT * FROM subjects WHERE class_id = ? ORDER BY page_no', [cls.id]);
    for (const sj of subjects) {
      const comps = D.COMPS[sj.title] || P.presetComps(sj.kind);
      const isSed = sj.kind === 'sed';
      await q('UPDATE subjects SET teacher_user_id = ?, teacher_name = ?, ar_title = COALESCE(ar_title, ?) WHERE id = ?',
        [isSed ? waliId : (teacherId[sj.title] || null), isSed ? wn : (D.TEACHERS[sj.title] ? D.TEACHERS[sj.title][1] : null), P.AR_TITLE[sj.kind] || null, sj.id]);
      await q('DELETE FROM report_records WHERE subject_id = ?', [sj.id]);
      await q('DELETE FROM competencies WHERE subject_id = ? AND student_id IS NOT NULL', [sj.id]);
      const compIds = await RD.saveCompetencies(sj.id, comps.map(c => Object.assign({ id: 0 }, c)));

      if (isSed) await RD.saveSubjectSettings(sj.id, { sed: { place: settings.report_place || 'Tangerang', principal: settings.principal_name || '', date: '2026-12-18', hadj: 1, hijri: dates.hijri, masehi: dates.masehi, showProm: true } });
      if (sj.title === 'CHEMISTRY' && ci === 0) await RD.saveSubjectSettings(sj.id, { ctpl: Object.assign({ on: true }, P.ctSample('general')) });

      /* Tahfizh: siswa ke-3 punya daftar surah sendiri + guru tahfizh sendiri */
      const ownComps = {};
      if (sj.kind === 'tahfizh' && students[2]) {
        ownComps[students[2].id] = await RD.saveCompetencies(sj.id, [{ id: 0, ar: 'سورة الملك', en: 'QS. Al Mulk: 1 – 30' }, { id: 0, ar: 'سورة القلم', en: 'QS. Al Qalam: 1 – 52' }], students[2].id);
      }

      const recRows = [], ratingPlan = [];
      for (const st of students) {
        /* siswa terakhir sengaja belum dinilai di beberapa mapel (agar progres terlihat) */
        if (st.i === N_STUDENTS - 1 && ['MATHEMATICS', 'HISTORY', 'GEOGRAPHY', 'ARTS'].includes(sj.title)) continue;
        const x = {};
        if (sj.kind === 'english') Object.assign(x, { L: between(5, 7.5, 0.5), R: between(5, 7.5, 0.5), W: between(4.5, 7, 0.5), S: between(5, 7.5, 0.5) });
        if (isSed) Object.assign(x, { sick: Math.floor(rnd() * 4), perm: Math.floor(rnd() * 3), abs: rnd() < 0.8 ? 0 : 1, prom: 'yes' });
        const manual = st.i === 1 && sj.title === 'BAHASA INDONESIA';
        recRows.push([sj.id, st.id, manual ? 0 : 1, manual ? 'Ananda menunjukkan kemajuan yang baik dalam menulis teks laporan. Pertahankan semangat membaca, ya.' : null,
          sj.kind === 'tahfizh' && st.i === 2 ? 'Ust. Zainal Abidin, Al-Hafidz' : null,
          x.L == null ? null : x.L, x.R == null ? null : x.R, x.W == null ? null : x.W, x.S == null ? null : x.S,
          x.sick == null ? null : x.sick, x.perm == null ? null : x.perm, x.abs == null ? null : x.abs, x.prom || null]);
        const useComps = ownComps[st.id] || compIds;
        useComps.forEach(cid => {
          (sj.kind === 'tahfizh' ? [0, 1, 2] : [0]).forEach(asp => {
            const g = grade(st.profile);
            const withScore = sj.kind === 'general' || sj.kind === 'english';
            const sc = withScore ? Math.round(between(SCORE_RANGE[g][0], SCORE_RANGE[g][1], 1)) : null;
            ratingPlan.push({ st: st.id, cid, asp, g, sc });
          });
        });
      }
      if (!recRows.length) continue;
      await q(`INSERT INTO report_records (subject_id, student_id, auto_comment, comment, teacher_override, ielts_listening, ielts_reading, ielts_writing, ielts_speaking,
               sick_days, permission_days, absent_days, promotion) VALUES ?`, [recRows]);
      const recs = await q('SELECT id, student_id FROM report_records WHERE subject_id = ? AND student_id IN (?)', [sj.id, ids]);
      const recId = {}; recs.forEach(r => { recId[r.student_id] = r.id; });
      const ratRows = ratingPlan.filter(r => recId[r.st]).map(r => [recId[r.st], r.cid, r.asp, r.g, r.sc]);
      if (ratRows.length) await q('INSERT INTO ratings (record_id, competency_id, aspect, grade, score) VALUES ?', [ratRows]);
      nRat += ratRows.length;
    }
    console.log('✓ Kelas ' + cls.name + ': ' + students.length + ' siswa, ' + subjects.length + ' mapel, wali ' + wn + ' (' + wu + ')');
  }
  console.log('\nSelesai: ' + classes.length + ' kelas, ' + nStu + ' siswa dummy, ' + nRat + ' nilai.');
  console.log('Login: vp / bella (admin) · guru & wali dummy: username di docs/07_DATA_DUMMY.md, password "' + PASSWORD + '"');
}

main().then(() => pool.end()).catch(e => { console.error('Gagal:', e.message); pool.end(); process.exit(1); });
