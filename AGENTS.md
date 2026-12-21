# AGENTS.md — aturan untuk AI yang mengerjakan repository ini (ChatGPT / Codex / Claude)

Baca juga: README.md, docs/02_STRUKTUR_DATABASE.md, docs/04_HANDOFF_CHATGPT.md, docs/06_SPESIFIKASI_FITUR.md.


## Tentang proyek
- Aplikasi rapor sekolah SMA Syafana Islamic School (Tangerang). Pemilik proyek: Wakil Kepala Sekolah bidang akademik.
- Saat ini berjalan sendiri di https://regen.syafana.sch.id ; nantinya akan menjadi modul di educore.syafana.sch.id.
- Repository GitHub: andrian91/upper (branch main). Server: VPS dengan aaPanel (Nginx reverse proxy -> Node, PM2/Node Project), MySQL 8.
- Asal-usul: port dari aplikasi HTML satu file "2627 SYAFANA REPORT GENERATOR". Logika komentar otomatis sudah dipindah 1:1.

## Teknologi
- Node.js >= 18, Express 4, mysql2/promise (pool), JWT di cookie httpOnly "sy_token", bcryptjs, multer (memoryStorage),
  exceljs, helmet (CSP: script-src 'self' — TIDAK BOLEH inline script / onclick), compression, dotenv.
- Frontend: vanilla JS tanpa build step, SPA dengan hash router, mobile first. Event lewat atribut data-act + event delegation.
- Cetak saat ini: HTML + CSS A4 lalu window.print().

## Struktur folder
server.js                   entry Express, mount route, error handler terpusat
src/config/db.js            pool + q(sql,params), one(sql,params), tx(async conn => ...)
src/middleware/auth.js      requireAuth, requireRole(...roles), classAccess(user,classId), subjectAccess(user,subjectId,needEdit)
src/routes/auth.js          /api/auth (login, logout, me, change-password). Ada LOGIN SEMENTARA hardcode vp/bella (admin), diatur .env FIXED_LOGIN=on|off, FIXED_LOGIN_USER, FIXED_LOGIN_PASS
src/routes/admin.js         /api/admin users, years, classes/:id (wali), classes/:id/seed-subjects, settings, logs (admin saja)
src/routes/classes.js       /api/classes, /my-subjects, /:id, /:id/subjects, /:id/students (+import xlsx, template.xlsx)
src/routes/subjects.js      /api/subjects/:id (GET/PUT/DELETE), /competencies, /copy-targets, /copy, /records/:sid (GET/PUT), /records/:sid/fill, /reset-comments, /excel (GET/POST)
src/routes/reports.js       /api/reports/class/:id/student/:sid, /leger.xlsx, /backup.json, /import-json
src/services/comment.js     MESIN KOMENTAR (genComment, genCommentSed, genCommentAr, genCommentTahfizh, tplComment, autoComment, commentOf, subjectSummary, ieltsOverall, gradeFromScore)
src/services/presets.js     CLASSES, CLASS_MAPEL, PAGE_TOTAL {G10:18,G12:15}, kindOfTitle, presetComps, ctSample
src/services/reportData.js  loadSubject, loadRecords, classStudents, present, saveRecord, saveSubjectSettings, saveCompetencies, getSettings
src/services/excel.js       readStudentSheet, subjectWorkbook, readSubjectScores, legerWorkbook, send
src/services/seeder.js      seedClassSubjects, seedYear
src/utils/http.js           HttpError, wrap, bad, forbidden, notFound
src/utils/audit.js          audit(userId, action, entity, entityId, detail)
public/index.html, public/css/app.css, public/css/report.css
public/js/api.js            API.get/post/put/del/upload, esc, toast, debounce, isAr
public/js/app.js            semua layar: viewLogin, viewHome, viewClass, viewSubject, viewGrade, viewReport, viewAdmin, viewAccount + route()
public/js/report.js         window.ReportRender(data) -> HTML halaman A4
database/schema.sql, database/seed.sql, scripts/init-db.js, scripts/seed.js, scripts/test-comment.js
scripts/seed-dummy.js       DATA DUMMY sesuai artifact (npm run db:dummy / db:dummy:reset); isi data di src/services/dummyData.js
docs/01..07                 (07 = daftar data & akun dummy)

## Database (MySQL, utf8mb4, InnoDB, FK ON DELETE CASCADE)
users(id, username UK, full_name, email, password_hash, role ENUM admin|wali|guru, is_active, last_login_at)
academic_years(id, name '2026/2027', semester 1|2, is_active)
classes(id, academic_year_id FK, code '10-1', name '10.1', level 10|11|12, layout ENUM G10|G12, homeroom_user_id FK users, homeroom_name)
students(id, nis UK, full_name, nickname, gender ENUM he|she)
class_students(class_id, student_id) PK gabungan, roll_no
subjects(id, class_id FK, page_no, kind ENUM tahfizh|arabic|islamic|english|general|sed, title, ar_title, teacher_user_id FK, teacher_name, gray_text, gray_text_ar, comment_style verb|topic, show_ielts)
subject_comment_templates(subject_id PK FK, is_enabled, level_a, level_b, level_c, level_d, strong_text, weak_text)
sed_settings(subject_id PK FK, place, principal_name, report_date, hijri_adjust, hijri_text, masehi_text, show_promotion)
competencies(id, subject_id FK, student_id FK NULL (=semua siswa; terisi = surah khusus siswa Tahfizh), sort_order, group_title, topic, text_ar, text_en)
competency_subs(id, competency_id FK, sort_order, text)
report_records(id, subject_id FK, student_id FK, UNIQUE(subject_id,student_id), auto_comment, comment, teacher_override,
  ielts_listening, ielts_reading, ielts_writing, ielts_speaking, ielts_overall, sick_days, permission_days, absent_days, promotion yes|no, updated_by)
ratings(id, record_id FK, competency_id FK, aspect 0|1|2 (Tahfizh: 0 Tahfizh, 1 Tajwid, 2 Makhraj), grade ENUM A|B|C|D|NA, score DECIMAL(5,2)), UNIQUE(record_id,competency_id,aspect)
settings(setting_key PK, setting_value): school_name, footer_doc_no, footer_issued, footer_revision, principal_name, report_place, grade_a_min 93, grade_b_min 84, grade_c_min 75
audit_logs(id, user_id, action, entity, entity_id, detail JSON, created_at)

## Data dummy
- Siswa dummy: NIS diawali "9" (mis. 9010001). Akun dummy: email @dummy.syafana.sch.id. Dihapus bersih dengan npm run db:dummy:reset.
- Jangan pernah menghapus data yang BUKAN dummy di skrip dummy.

## Aturan bisnis penting
- 1 mapel di 1 kelas = 1 halaman rapor. Kelas 10 = 18 halaman (G10), kelas 11–12 = 15 halaman (G12).
- Predikat A, B, C, D, NA (Tahfizh hanya A–D, 3 aspek). Nilai angka -> predikat: >=93 A, >=84 B, >=75 C, selain itu D.
- Komentar otomatis TIDAK disimpan; selalu dihitung ulang dengan E.commentOf(subject, student, rec) bila auto_comment=1.
- Bentuk objek mesin komentar:
  subject = { id, kind, title, arTitle, style, comps:[{id, group, topic, subs:[], ar, en}], ctpl:{on,A,B,C,D,kuat,lemah}|null, sed:{...} }
  student = { name, nick, gender:'he'|'she'|'' }
  rec = { ratings:{"<compId>":"A" | "<compId>#<aspect>":"B"}, scores:{key:number}, auto, comment, comps? (surah khusus), teacher, x:{L,R,W,S,O,sick,perm,abs,prom} }
- Hak akses: admin semua; wali = kelas dengan homeroom_user_id dirinya (kelola siswa, semua mapel kelas itu, leger);
  guru = mapel dengan teacher_user_id dirinya (baca daftar siswa kelas itu).
- Kode mapel di Excel: C1, C2, ... sesuai urutan competency. Tahfizh: "C1 Tahfizh", "C1 Tajwid", "C1 Makhraj".

## Aturan menjawab (WAJIB)
1. Bahasa penjelasan & teks UI: Bahasa Indonesia. Teks isi rapor tetap Inggris/Arab seperti template.
2. Kerjakan langsung di repository: buat branch baru per fitur (fitur/<nama-singkat>), commit kecil dengan pesan Bahasa Indonesia, lalu buka Pull Request ke main. Jangan push langsung ke main.
   Bila hanya bisa membaca repo (tanpa akses tulis), berikan file LENGKAP siap ditimpa beserta path-nya.
3. Jangan mengubah file yang tidak perlu. Jangan mengganti framework/arsitektur tanpa saya minta.
4. Semua SQL pakai placeholder ?, transaksi lewat tx(). Error lewat bad()/forbidden()/notFound(), handler dibungkus wrap().
5. Frontend: tanpa inline script/handler (CSP). Pakai data-act + delegation, fungsi viewX() + shell(). Mobile first, tombol >= 44px.
6. Bila butuh tabel/kolom baru: buat file migrasi database/migrations/NNN_nama.sql dan sebutkan cara menjalankannya.
7. Bila butuh paket npm baru: sebutkan perintah npm install-nya dan pastikan bisa jalan di Node 18+ tanpa build native yang rumit.
8. Di deskripsi Pull Request / akhir jawaban tulis: (a) daftar file yang berubah, (b) perintah untuk menguji (curl / langkah di browser),
   (c) perintah deploy ke server: git pull, npm install --omit=dev, jalankan migrasi bila ada, restart Node Project.
9. Jangan menulis password/rahasia nyata di kode; pakai .env.
10. Bila ada yang kurang jelas, tanyakan dulu maksimal 3 pertanyaan sebelum menulis kode.
11. Sebelum PR: jalankan `npm install`, `node --check` pada file JS yang diubah, dan `npm test`. Bila ada MySQL di lingkungan kerja, jalankan juga `npm run db:init && npm run db:seed && npm run db:dummy` lalu uji endpoint dengan curl memakai data dummy (admin vp / bella; guru mis. bu.sari, wali mis. wali.101, password guru12345 — lihat docs/07_DATA_DUMMY.md).
    Fitur baru yang menambah data (tabel/kolom) WAJIB ikut memperbarui scripts/seed-dummy.js agar data dummy tetap lengkap.
12. Spesifikasi detail tiap fitur ada di docs/06_SPESIFIKASI_FITUR.md — baca bagian fitur yang diminta sebelum mulai.
