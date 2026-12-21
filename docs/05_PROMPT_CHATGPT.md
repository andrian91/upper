# Paket Prompt ChatGPT — melanjutkan proyek Syafana Rapor (regen.syafana.sch.id)

Cara pakai singkat:
1. **Setiap membuka chat baru** di ChatGPT, tempel **PROMPT 0 (Konteks Proyek)** lebih dulu.
2. Lalu tempel **satu** prompt fitur (PROMPT 1, 2, …) **beserta isi file yang disebut** di bagian "Lampirkan".
   ChatGPT tidak bisa melihat repository Anda kecuali GitHub-nya disambungkan, jadi file harus ditempel/diunggah.
3. Satu chat = satu fitur. Setelah selesai, salin hasil ke repository, uji, commit, lalu buka chat baru untuk fitur berikutnya.
4. Bila ada error, pakai **PROMPT D (Debug)**.

Urutan fitur yang disarankan: 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10 → 11.

---

## PROMPT 0 — Konteks Proyek (tempel di awal setiap chat baru)

```
Kamu adalah senior full-stack developer yang membantu saya melanjutkan proyek "Syafana Rapor".
Bacalah konteks ini baik-baik dan ikuti aturannya di semua jawaban.

## Tentang proyek
- Aplikasi rapor sekolah SMA Syafana Islamic School (Tangerang). Saya Wakil Kepala Sekolah bidang akademik.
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
docs/01..05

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
2. Berikan file LENGKAP yang siap ditimpa (bukan potongan) untuk setiap file yang diubah/dibuat, diawali path-nya.
   Bila file sangat panjang dan hanya sedikit berubah, beri blok "cari ... ganti dengan ..." yang persis.
3. Jangan mengubah file yang tidak perlu. Jangan mengganti framework/arsitektur tanpa saya minta.
4. Semua SQL pakai placeholder ?, transaksi lewat tx(). Error lewat bad()/forbidden()/notFound(), handler dibungkus wrap().
5. Frontend: tanpa inline script/handler (CSP). Pakai data-act + delegation, fungsi viewX() + shell(). Mobile first, tombol >= 44px.
6. Bila butuh tabel/kolom baru: buat file migrasi database/migrations/NNN_nama.sql dan sebutkan cara menjalankannya.
7. Bila butuh paket npm baru: sebutkan perintah npm install-nya dan pastikan bisa jalan di Node 18+ tanpa build native yang rumit.
8. Akhiri setiap jawaban dengan: (a) daftar file yang berubah, (b) perintah untuk menguji (curl / langkah di browser),
   (c) perintah deploy ke server: git pull, npm install --omit=dev, jalankan migrasi bila ada, restart Node Project.
9. Jangan menulis password/rahasia nyata di kode; pakai .env.
10. Bila ada yang kurang jelas, tanyakan dulu maksimal 3 pertanyaan sebelum menulis kode.

Balas "Siap" dan ringkas pemahamanmu dalam 5 poin. Setelah itu saya kirim tugas pertama.
```

---

## PROMPT 1 — Ekspor PDF rapor server-side (identik template)

**Lampirkan:** `src/services/reportData.js`, `src/services/comment.js`, `src/routes/reports.js`, `public/js/report.js`, `public/css/report.css`, `package.json`.

```
Tugas: buat ekspor PDF rapor di SERVER (bukan window.print), tata letak mengikuti template sekolah.

Endpoint baru di src/routes/reports.js:
- GET /api/reports/class/:id/student/:sid.pdf      -> rapor lengkap 1 siswa (semua mapel, urut page_no). Nama file: <NIS>.pdf (bila NIS kosong: nama siswa).
- GET /api/reports/subject/:subjectId/student/:sid.pdf -> 1 halaman mapel itu saja.
- GET /api/reports/class/:id/all.zip               -> ZIP berisi PDF semua siswa yang punya nilai (paket "archiver").
Hak akses sama dengan endpoint JSON yang ada (classAccess/subjectAccess; guru hanya halaman mapelnya).

Buat src/services/pdfReport.js memakai "pdfkit". Font: bundel di assets/fonts/ — Latin "Arimo" atau "Liberation Sans" (pengganti Arial),
Arab "Amiri" atau "Noto Naskh Arabic" (pengganti Sakkal Majalla). Arab harus tampil benar (shaping + RTL): pakai fitur pdfkit
features ['rlig','liga'] dan urutan RTL; uji dengan teks "اللّغــة العـربيّـة".

Spesifikasi halaman (satuan point, A4 595.28 x 841.89):
- Margin isi: kiri 28.35, kanan sampai x=557.93, atas 22, batas bawah isi 788. Footer di y≈811.5, ukuran 8.5:
  "Document No.: {footer_doc_no}" x=28.35 | "Issued Date: {footer_issued}" x=222 | "Revision No.: {footer_revision}" x=352 | "Page {page_no} of {18|15}" rata kanan di x=552.5.
- Nama siswa: rata kanan, italic, 11pt, lalu 2 baris kosong. Judul mapel: tengah, bold 14pt (Arabic/Islamic/Tahfizh: judul Arab bold 17pt di atasnya, judul Inggris bold 12pt).
- Mapel umum/English: tabel di x=56.25, kolom [27.3, 345.6, 28.1, 25.75, 25.6, 25.15, 26.7].
  Header 2 baris: NO | COMPETENCIES | ACHIEVEMENT (colspan 5) lalu A B C D NA. Baris abu-abu (fill gray 0.6, bold) "Students are able to:".
  Baris competency: nomor tengah; topic bold + sub topic berbullet indent 30pt bila ada sub; centang ✓ di kolom predikat. Tinggi baris min 21.6.
  "Judul bagian" (group) memulai tabel baru dengan judul bold 10.5pt indent 22.
  English + show_ielts: tabel IELTS di bawahnya: kolom [70, 83.4 x5] header Listening Reading Writing Speaking Overall.
- Arabic/Islamic: tabel x=51.75, kolom [31.95, 332.55, 27, 27, 27, 25.55, 27.5]. Header dua bahasa: "الرقم/NO", "القدرات/COMPETENCIES"
  (Islamic: "الكفايات"), "التحصيل/ACHIEVEMENT", simbol predikat Arab: A=م, B=جج, C=ج, D=ل, NA=ض di atas huruf Latin.
  Baris abu-abu fill 0.75: "Students are able to : الطلاب قادرون على:". Sel competency: baris Arab (RTL, 12pt) lalu baris English 10pt.
- Tahfizh: tabel x=32.35, kolom [34, 170, lalu 12 kolom x 26]. Header: NO, COMPETENCIES, lalu 3 grup (تحفيظ Tahfizh, تجويد Tajwid, مخرج Makhraj) masing-masing 4 kolom A–D.
  Baris abu-abu: "Students are able to memorize : الطلاب قادرون على حفظ:". Nama guru: teacher_override siswa bila ada, selain itu teacher_name.
- Komentar: "Comment :" (Arab: "Comment / ملاحظة عامة :"), teks justify 10.5pt indent 22.5 (Arab: RTL 13pt), lalu baris
  "Teacher’s Name" + nama guru di atas garis bawah (lebar 198pt mulai x=249.75).
- SED (Social Emotional Development): tabel competency x=34 kolom [28,342,31,31,31,31,31], lalu kotak berbingkai kolom [169,12,30,55,94,165]:
  pita abu-abu RECOMMENDATION + teks rekomendasi (line-height 1.5, kotak memanjang sampai dekat footer), ATTENDANCE (Sick/Permission/Absent : n Days),
  PROMOTION (Promoted / Not Promoted dengan kotak centang) hanya bila show_promotion=1, lalu "{place}," dan tanggal Hijriah di atas garis + Masehi di bawahnya
  (akhiran st/nd/rd/th superscript), tanda tangan Parent’s Signature | Homeroom Teacher’s Signature (nama wali digaris bawah), lalu Principal’s Signature (nama kepala sekolah digaris bawah).
- ATURAN 1 MAPEL = 1 HALAMAN: bila isi melebihi batas bawah, perkecil semua ukuran font & tinggi baris bertahap (faktor 0.96, 0.93, ... sampai 0.4) sampai muat.

Gunakan data dari reportData (loadSubject, loadRecords, classStudents, present) dan komentar dari E.commentOf — jangan menulis ulang logika komentar.
Tambahkan tombol di frontend: di layar rapor (viewReport) "⬇ PDF siswa ini", di tab Rapor & leger kelas "⬇ PDF semua siswa (ZIP)",
dan di layar penilaian "⬇ PDF mapel ini". Tunjukkan progres sederhana (toast) saat ZIP dibuat.
```

---

## PROMPT 2 — Ekspor Word (.docx)

**Lampirkan:** `src/services/pdfReport.js` (hasil Prompt 1), `src/routes/reports.js`, `package.json`.

```
Tugas: ekspor Word (.docx) dengan tata letak sama seperti PDF di src/services/pdfReport.js.
Pakai paket npm "docx". Buat src/services/docxReport.js yang memakai deskripsi tata letak yang sama
(sebaiknya refactor: pindahkan deskripsi halaman ke src/services/layout.js berupa blok {paragraf, tabel, spasi} dalam point,
lalu pdfReport.js dan docxReport.js sama-sama merender blok itu).
- Ukuran A4, margin kiri 567 twip, kanan 747 twip. Satu section per mapel, footer per section: "Document No.: … Issued Date: … Revision No.: … Page x of y".
- Font Latin Arial, font Arab "Sakkal Majalla" (w:cs) dengan w:rtl dan paragraf w:bidi; centang pakai simbol Wingdings F0FC.
- Baris abu-abu pakai shading. Tabel layout fixed dengan lebar kolom persis seperti spesifikasi PDF.
Endpoint: GET /api/reports/class/:id/student/:sid.docx, /api/reports/subject/:subjectId/student/:sid.docx, /api/reports/class/:id/all-docx.zip.
Tambahkan pilihan format (PDF / Word) di frontend pada tombol unduh yang dibuat di Prompt 1.
```

---

## PROMPT 3 — Dasbor progres untuk admin & wali kelas

**Lampirkan:** `src/routes/admin.js`, `src/routes/classes.js`, `public/js/app.js`.

```
Tugas: dasbor progres penilaian.
- Endpoint GET /api/admin/progress (admin): per kelas & per mapel -> jumlah siswa, siswa yang semua competency-nya sudah dinilai,
  siswa sebagian, belum sama sekali, nama guru pengampu, terakhir diubah (MAX report_records.updated_at). Satu query efisien (hindari N+1).
- Endpoint GET /api/classes/:id/progress (wali kelas kelas itu): sama tapi untuk satu kelas.
- Frontend: tab baru "Progres" di menu Admin dan di layar Kelas. Tampilkan kartu per mapel dengan progress bar,
  filter "belum selesai saja", urut dari yang paling sedikit. Ketuk kartu -> buka mapel.
- Tombol "⬇ Rekap progres (Excel)".
```

---

## PROMPT 4 — Tinjau & edit komentar semua siswa dalam satu layar

**Lampirkan:** `src/routes/subjects.js`, `src/services/reportData.js`, `public/js/app.js`, `public/css/app.css`.

```
Tugas: tab baru "Komentar" di layar mapel (viewSubject).
- Menampilkan semua siswa: nama, ringkasan predikat (mis. A A B C), dan textarea komentar (dir="auto", Arab tampil RTL).
- Kotak pencarian nama. Badge "otomatis"/"manual" per siswa, tombol "↻ otomatis" per siswa.
- Mengetik = komentar manual (auto=false) disimpan otomatis dengan debounce 700 ms memakai PUT /api/subjects/:id/records/:sid { auto:false, comment }.
- Tombol "Salin semua komentar" (clipboard) dan "⬇ Komentar (Excel)" berisi NIS, nama, komentar.
- Tanpa endpoint baru bila bisa memakai GET /api/subjects/:id yang sudah mengembalikan progress.comment per siswa.
```

---

## PROMPT 5 — Impor akun guru dari Excel + reset password

**Lampirkan:** `src/routes/admin.js`, `src/services/excel.js`, `public/js/app.js`.

```
Tugas: di menu Admin -> Pengguna:
- "⬇ Template akun" (Excel: Username | Nama lengkap | Email | Peran (guru/wali/admin) | Password awal) dan "⬆ Impor akun".
  Username yang sudah ada -> diperbarui nama/email/peran (password hanya diganti bila kolom diisi). Password awal minimal 8 karakter;
  bila kosong buat password acak 10 karakter dan kembalikan daftar username+password baru agar bisa diunduh sekali (Excel).
- Opsi kolom "Kelas wali" (mis. 10.1) dan "Mapel diampu" (format "10.1:CHEMISTRY; 10.2:CHEMISTRY") yang langsung mengisi
  classes.homeroom_user_id dan subjects.teacher_user_id/teacher_name pada tahun ajaran aktif.
- Tombol "Reset password" per pengguna yang membuat password acak dan menampilkannya sekali.
Catat semua aksi dengan audit().
```

---

## PROMPT 6 — Kirim rapor ke Google Drive per siswa

**Lampirkan:** `src/routes/reports.js`, `src/services/pdfReport.js`, `.env.example`.

```
Tugas: kirim PDF rapor tiap siswa ke Google Drive sekolah.
- Pakai Google Drive API v3 dengan Service Account (googleapis). Kredensial dari .env: GDRIVE_CLIENT_EMAIL, GDRIVE_PRIVATE_KEY.
  Folder kelas berisi subfolder per siswa bernama "NIS-NAMA SISWA". Cocokkan subfolder lewat NIS di awal nama, bila tidak ada lewat nama.
- Admin/wali mengisi ID/link folder kelas di pengaturan kelas (kolom baru classes.drive_folder_id lewat migrasi).
- Endpoint POST /api/reports/class/:id/drive { what:'full'|'subject', subjectId?, studentIds?, overwrite:true } -> proses berurutan,
  kembalikan status per siswa (ok / folder tidak ditemukan / gagal). File lama bernama sama dipindah ke trash bila overwrite.
- Frontend: dialog pratinjau daftar siswa -> folder tujuan, lalu tombol "Kirim sekarang" dengan progres per siswa.
- Tulis panduan setup Service Account (berbagi folder ke email service account) di docs/06_GOOGLE_DRIVE.md.
```

---

## PROMPT 7 — PWA + tetap bisa menilai saat sinyal lemah

**Lampirkan:** `public/index.html`, `public/js/api.js`, `public/js/app.js`, `server.js`.

```
Tugas: jadikan PWA yang nyaman di HP guru.
- public/sw.js: cache aset statis (cache-first, versi cache), API selalu network-first; manifest dengan ikon 192/512 (buat SVG/PNG sederhana warna #1f5fa8 bertuliskan "R").
- Antrian simpan offline di layar penilaian: bila PUT nilai gagal karena jaringan, simpan ke IndexedDB dan kirim ulang otomatis saat online
  (event 'online'), tampilkan status "Menunggu sinyal (n perubahan)". Urutan per siswa dipertahankan.
- Banner "Pasang aplikasi" (beforeinstallprompt) di beranda.
- Pastikan CSP helmet tetap aman (tambahkan worker-src 'self' dan manifest-src 'self').
```

---

## PROMPT 8 — Integrasi login dengan EduCore (SSO)

**Lampirkan:** `src/routes/auth.js`, `src/middleware/auth.js`, `.env.example`, dan penjelasan singkat cara login EduCore (teknologi & apakah bisa membuat token).

```
Tugas: siapkan login tunggal dari educore.syafana.sch.id ke regen.syafana.sch.id.
Mekanisme: EduCore membuat token JWT HS256 berumur 60 detik berisi { sub: <id user educore>, username, name, email, role: 'admin'|'wali'|'guru', iat, exp }
ditandatangani SSO_SHARED_SECRET (sama di kedua aplikasi), lalu mengarahkan browser ke https://regen.syafana.sch.id/sso?token=...
- Route GET /sso: verifikasi token (exp, issuer EDUCORE, cegah pakai ulang dengan menyimpan jti 5 menit), cari/buat user lokal
  (kolom baru users.external_id lewat migrasi), set cookie sy_token, redirect ke /#/.
- .env: SSO_ENABLED, SSO_SHARED_SECRET, SSO_ISSUER, EDUCORE_URL. Bila SSO_ENABLED=on dan FIXED_LOGIN=off, halaman login menampilkan tombol
  "Masuk lewat EduCore" (ke EDUCORE_URL/sso/regen) selain form biasa (form biasa bisa dimatikan dengan LOCAL_LOGIN=off).
- Logout mengarahkan ke EDUCORE_URL/logout bila SSO aktif.
- Berikan juga contoh kode sisi EduCore (pembuat token) dalam [Laravel/PHP atau Node.js — sesuaikan dengan teknologi EduCore yang saya sebutkan].
```

---

## PROMPT 9 — Sinkronisasi guru & siswa dari EduCore

**Lampirkan:** `src/routes/admin.js`, `src/routes/classes.js`, `src/services/seeder.js`, dan contoh JSON data dari EduCore.

```
Tugas: ambil data guru, kelas, dan siswa dari API EduCore supaya tidak diketik ulang.
- Service src/services/educoreSync.js: GET {EDUCORE_URL}/api/... dengan header Authorization: Bearer EDUCORE_API_TOKEN.
  Cocokkan siswa lewat NIS, guru lewat email/username, kelas lewat nama kelas (10.1 dst.) pada tahun ajaran aktif.
- Mode "pratinjau" (dry-run) menampilkan: akan ditambah, diubah, dikeluarkan — lalu tombol "Terapkan".
- Tidak pernah menghapus nilai; siswa yang tidak ada lagi hanya dikeluarkan dari class_students.
- Menu Admin -> "Sinkron EduCore" dan perintah CLI npm run sync:educore untuk cron aaPanel.
(Sesuaikan endpoint dengan contoh JSON yang saya lampirkan.)
```

---

## PROMPT 10 — Bisa dipasang di sub-path (educore.syafana.sch.id/rapor)

**Lampirkan:** `server.js`, `public/index.html`, `public/js/api.js`, `public/js/app.js`, `public/js/report.js`.

```
Tugas: dukung BASE_PATH dari .env (default kosong) agar aplikasi bisa berjalan di https://educore.syafana.sch.id/rapor
tanpa merusak regen.syafana.sch.id.
- Server: mount semua route & static di BASE_PATH; cookie path = BASE_PATH || '/'.
- Frontend: semua URL '/api/...', '/css', '/js', link unduhan, dan manifest memakai prefix dari <meta name="base-path"> yang diisi server
  saat mengirim index.html. Tidak ada URL absolut yang tertinggal (berikan perintah grep untuk memastikannya).
- Contoh konfigurasi Nginx aaPanel untuk location /rapor/ -> proxy ke port aplikasi.
```

---

## PROMPT 11 — Pengujian otomatis & migrasi database berversi

**Lampirkan:** `package.json`, `server.js`, `src/config/db.js`, `scripts/init-db.js`, `database/schema.sql`.

```
Tugas:
1. Sistem migrasi sederhana: tabel schema_migrations(version, applied_at), folder database/migrations/NNN_*.sql,
   perintah npm run db:migrate yang menjalankan migrasi yang belum ada secara berurutan dalam transaksi bila memungkinkan.
   Jadikan schema.sql sekarang sebagai 001_initial.sql.
2. Tes API dengan node:test + supertest terhadap database uji (DB_NAME_TEST di .env): login (termasuk vp/bella), hak akses guru vs wali,
   simpan nilai + komentar otomatis, impor Excel nilai, leger, impor JSON aplikasi lama. Perintah: npm run test:api.
3. Refactor server.js agar app bisa diimpor tanpa listen (module.exports = app; listen hanya bila require.main === module).
```

---

## PROMPT S — Pengamanan sebelum dipakai semua guru

**Lampirkan:** `server.js`, `src/routes/auth.js`, `.env.example`.

```
Tugas: audit & perkuat keamanan sebelum produksi.
- Checklist: matikan/ubah login hardcode (FIXED_LOGIN), JWT_SECRET kuat, cookie secure di HTTPS, rate limit login berbasis
  express-rate-limit, batasi ukuran upload, header keamanan, validasi input (panjang teks, enum), log percobaan login gagal,
  sesi berakhir saat password diganti (token versi di users.token_version).
- Berikan perubahan kode + daftar langkah di server aaPanel (firewall port 3000 tertutup dari luar, hanya Nginx yang terbuka, backup harian).
```

---

## PROMPT D — Debug (pakai kapan saja ada error)

```
Ada error di Syafana Rapor (regen.syafana.sch.id).
Yang saya lakukan: [langkah persis, mis. "guru menekan tombol Impor nilai Excel di mapel CHEMISTRY 10.2"]
Yang terjadi: [pesan di layar]
Log server (Node Project -> Log, atau pm2 logs syafana-rapor --lines 50):
[tempel log]
Console browser (F12 -> Console), bila ada:
[tempel]
File terkait yang saya lampirkan: [nama file]
Cari penyebabnya, jelaskan singkat, lalu berikan perbaikan sesuai aturan menjawab.
```

---

## PROMPT U — Perubahan kecil / permintaan guru

```
Permintaan dari guru/wali kelas: [tuliskan, mis. "di layar penilaian nomor competency ditulis C1, C2 bukan 1, 2"]
Lampiran: [file yang menurutmu terkait, atau minta saya mengirim file yang kamu butuhkan]
Kerjakan perubahan sekecil mungkin sesuai aturan menjawab.
```

---

## PROMPT R — Review kode hasil ChatGPT sebelum di-commit

```
Berikut file yang sudah kamu buat sebelumnya: [tempel].
Review sebagai reviewer yang ketat: cari bug, celah keamanan (SQL injection, akses data kelas lain, XSS karena tidak memakai esc()),
pelanggaran CSP (inline script), query N+1, dan ketidaksesuaian dengan Aturan menjawab. Beri daftar temuan berurutan dari yang paling parah
lalu versi file yang sudah diperbaiki.
```

---

## Setelah ChatGPT memberi kode: cara memasukkan ke proyek

1. Timpa/buat file sesuai path yang diberikan (di laptop dengan VS Code, atau langsung di GitHub → *Add file / Edit*).
2. Uji di laptop: `npm install`, `npm start`, buka `http://localhost:3000`, login `vp` / `bella`.
3. Commit & push:
   ```bash
   git add -A
   git commit -m "Fitur: <nama fitur>"
   git push origin main
   ```
4. Di server aaPanel (Terminal):
   ```bash
   cd /www/wwwroot/regen.syafana.sch.id
   git pull
   npm install --omit=dev
   npm run db:migrate        # bila sudah ada sistem migrasi (Prompt 11) atau jalankan file SQL baru
   ```
   lalu **Restart** di Website → Node Project.
5. Cek `https://regen.syafana.sch.id/api/health`.

Tips: bila ChatGPT mulai "lupa" aturan di chat yang panjang, buka chat baru, tempel PROMPT 0 lagi, dan lanjutkan dari file terakhir.
