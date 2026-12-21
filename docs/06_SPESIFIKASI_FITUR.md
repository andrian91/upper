# Spesifikasi Fitur Lanjutan — Syafana Rapor

Dipakai oleh ChatGPT/Codex saat diminta "kerjakan Fitur N". Setiap fitur dikerjakan di branch sendiri lalu Pull Request ke `main`.

---

## Fitur 1 — Ekspor PDF rapor server-side (identik template)

File utama yang terlibat: `src/services/reportData.js`, `src/services/comment.js`, `src/routes/reports.js`, `public/js/report.js`, `public/css/report.css`, `package.json`.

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

---

## Fitur 2 — Ekspor Word (.docx)

File utama yang terlibat: `src/services/pdfReport.js` (hasil Prompt 1), `src/routes/reports.js`, `package.json`.

Tugas: ekspor Word (.docx) dengan tata letak sama seperti PDF di src/services/pdfReport.js.
Pakai paket npm "docx". Buat src/services/docxReport.js yang memakai deskripsi tata letak yang sama
(sebaiknya refactor: pindahkan deskripsi halaman ke src/services/layout.js berupa blok {paragraf, tabel, spasi} dalam point,
lalu pdfReport.js dan docxReport.js sama-sama merender blok itu).
- Ukuran A4, margin kiri 567 twip, kanan 747 twip. Satu section per mapel, footer per section: "Document No.: … Issued Date: … Revision No.: … Page x of y".
- Font Latin Arial, font Arab "Sakkal Majalla" (w:cs) dengan w:rtl dan paragraf w:bidi; centang pakai simbol Wingdings F0FC.
- Baris abu-abu pakai shading. Tabel layout fixed dengan lebar kolom persis seperti spesifikasi PDF.
Endpoint: GET /api/reports/class/:id/student/:sid.docx, /api/reports/subject/:subjectId/student/:sid.docx, /api/reports/class/:id/all-docx.zip.
Tambahkan pilihan format (PDF / Word) di frontend pada tombol unduh yang dibuat di Prompt 1.

---

## Fitur 3 — Dasbor progres untuk admin & wali kelas

File utama yang terlibat: `src/routes/admin.js`, `src/routes/classes.js`, `public/js/app.js`.

Tugas: dasbor progres penilaian.
- Endpoint GET /api/admin/progress (admin): per kelas & per mapel -> jumlah siswa, siswa yang semua competency-nya sudah dinilai,
  siswa sebagian, belum sama sekali, nama guru pengampu, terakhir diubah (MAX report_records.updated_at). Satu query efisien (hindari N+1).
- Endpoint GET /api/classes/:id/progress (wali kelas kelas itu): sama tapi untuk satu kelas.
- Frontend: tab baru "Progres" di menu Admin dan di layar Kelas. Tampilkan kartu per mapel dengan progress bar,
  filter "belum selesai saja", urut dari yang paling sedikit. Ketuk kartu -> buka mapel.
- Tombol "⬇ Rekap progres (Excel)".

---

## Fitur 4 — Tinjau & edit komentar semua siswa dalam satu layar

File utama yang terlibat: `src/routes/subjects.js`, `src/services/reportData.js`, `public/js/app.js`, `public/css/app.css`.

Tugas: tab baru "Komentar" di layar mapel (viewSubject).
- Menampilkan semua siswa: nama, ringkasan predikat (mis. A A B C), dan textarea komentar (dir="auto", Arab tampil RTL).
- Kotak pencarian nama. Badge "otomatis"/"manual" per siswa, tombol "↻ otomatis" per siswa.
- Mengetik = komentar manual (auto=false) disimpan otomatis dengan debounce 700 ms memakai PUT /api/subjects/:id/records/:sid { auto:false, comment }.
- Tombol "Salin semua komentar" (clipboard) dan "⬇ Komentar (Excel)" berisi NIS, nama, komentar.
- Tanpa endpoint baru bila bisa memakai GET /api/subjects/:id yang sudah mengembalikan progress.comment per siswa.

---

## Fitur 5 — Impor akun guru dari Excel + reset password

File utama yang terlibat: `src/routes/admin.js`, `src/services/excel.js`, `public/js/app.js`.

Tugas: di menu Admin -> Pengguna:
- "⬇ Template akun" (Excel: Username | Nama lengkap | Email | Peran (guru/wali/admin) | Password awal) dan "⬆ Impor akun".
  Username yang sudah ada -> diperbarui nama/email/peran (password hanya diganti bila kolom diisi). Password awal minimal 8 karakter;
  bila kosong buat password acak 10 karakter dan kembalikan daftar username+password baru agar bisa diunduh sekali (Excel).
- Opsi kolom "Kelas wali" (mis. 10.1) dan "Mapel diampu" (format "10.1:CHEMISTRY; 10.2:CHEMISTRY") yang langsung mengisi
  classes.homeroom_user_id dan subjects.teacher_user_id/teacher_name pada tahun ajaran aktif.
- Tombol "Reset password" per pengguna yang membuat password acak dan menampilkannya sekali.
Catat semua aksi dengan audit().

---

## Fitur 6 — Kirim rapor ke Google Drive per siswa

File utama yang terlibat: `src/routes/reports.js`, `src/services/pdfReport.js`, `.env.example`.

Tugas: kirim PDF rapor tiap siswa ke Google Drive sekolah.
- Pakai Google Drive API v3 dengan Service Account (googleapis). Kredensial dari .env: GDRIVE_CLIENT_EMAIL, GDRIVE_PRIVATE_KEY.
  Folder kelas berisi subfolder per siswa bernama "NIS-NAMA SISWA". Cocokkan subfolder lewat NIS di awal nama, bila tidak ada lewat nama.
- Admin/wali mengisi ID/link folder kelas di pengaturan kelas (kolom baru classes.drive_folder_id lewat migrasi).
- Endpoint POST /api/reports/class/:id/drive { what:'full'|'subject', subjectId?, studentIds?, overwrite:true } -> proses berurutan,
  kembalikan status per siswa (ok / folder tidak ditemukan / gagal). File lama bernama sama dipindah ke trash bila overwrite.
- Frontend: dialog pratinjau daftar siswa -> folder tujuan, lalu tombol "Kirim sekarang" dengan progres per siswa.
- Tulis panduan setup Service Account (berbagi folder ke email service account) di docs/06_GOOGLE_DRIVE.md.

---

## Fitur 7 — PWA + tetap bisa menilai saat sinyal lemah

File utama yang terlibat: `public/index.html`, `public/js/api.js`, `public/js/app.js`, `server.js`.

Tugas: jadikan PWA yang nyaman di HP guru.
- public/sw.js: cache aset statis (cache-first, versi cache), API selalu network-first; manifest dengan ikon 192/512 (buat SVG/PNG sederhana warna #1f5fa8 bertuliskan "R").
- Antrian simpan offline di layar penilaian: bila PUT nilai gagal karena jaringan, simpan ke IndexedDB dan kirim ulang otomatis saat online
  (event 'online'), tampilkan status "Menunggu sinyal (n perubahan)". Urutan per siswa dipertahankan.
- Banner "Pasang aplikasi" (beforeinstallprompt) di beranda.
- Pastikan CSP helmet tetap aman (tambahkan worker-src 'self' dan manifest-src 'self').

---

## Fitur 8 — Integrasi login dengan EduCore (SSO)

File utama yang terlibat: `src/routes/auth.js`, `src/middleware/auth.js`, `.env.example`, dan penjelasan singkat cara login EduCore (teknologi & apakah bisa membuat token).

Tugas: siapkan login tunggal dari educore.syafana.sch.id ke regen.syafana.sch.id.
Mekanisme: EduCore membuat token JWT HS256 berumur 60 detik berisi { sub: <id user educore>, username, name, email, role: 'admin'|'wali'|'guru', iat, exp }
ditandatangani SSO_SHARED_SECRET (sama di kedua aplikasi), lalu mengarahkan browser ke https://regen.syafana.sch.id/sso?token=...
- Route GET /sso: verifikasi token (exp, issuer EDUCORE, cegah pakai ulang dengan menyimpan jti 5 menit), cari/buat user lokal
  (kolom baru users.external_id lewat migrasi), set cookie sy_token, redirect ke /#/.
- .env: SSO_ENABLED, SSO_SHARED_SECRET, SSO_ISSUER, EDUCORE_URL. Bila SSO_ENABLED=on dan FIXED_LOGIN=off, halaman login menampilkan tombol
  "Masuk lewat EduCore" (ke EDUCORE_URL/sso/regen) selain form biasa (form biasa bisa dimatikan dengan LOCAL_LOGIN=off).
- Logout mengarahkan ke EDUCORE_URL/logout bila SSO aktif.
- Berikan juga contoh kode sisi EduCore (pembuat token) dalam bahasa yang dipakai EduCore (tanyakan ke pengguna bila belum disebut).

---

## Fitur 9 — Sinkronisasi guru & siswa dari EduCore

File utama yang terlibat: `src/routes/admin.js`, `src/routes/classes.js`, `src/services/seeder.js`, dan contoh JSON data dari EduCore.

Tugas: ambil data guru, kelas, dan siswa dari API EduCore supaya tidak diketik ulang.
- Service src/services/educoreSync.js: GET {EDUCORE_URL}/api/... dengan header Authorization: Bearer EDUCORE_API_TOKEN.
  Cocokkan siswa lewat NIS, guru lewat email/username, kelas lewat nama kelas (10.1 dst.) pada tahun ajaran aktif.
- Mode "pratinjau" (dry-run) menampilkan: akan ditambah, diubah, dikeluarkan — lalu tombol "Terapkan".
- Tidak pernah menghapus nilai; siswa yang tidak ada lagi hanya dikeluarkan dari class_students.
- Menu Admin -> "Sinkron EduCore" dan perintah CLI npm run sync:educore untuk cron aaPanel.
(Contoh JSON data EduCore akan diberikan pengguna di chat; tanyakan bila belum ada.)

---

## Fitur 10 — Bisa dipasang di sub-path (educore.syafana.sch.id/rapor)

File utama yang terlibat: `server.js`, `public/index.html`, `public/js/api.js`, `public/js/app.js`, `public/js/report.js`.

Tugas: dukung BASE_PATH dari .env (default kosong) agar aplikasi bisa berjalan di https://educore.syafana.sch.id/rapor
tanpa merusak regen.syafana.sch.id.
- Server: mount semua route & static di BASE_PATH; cookie path = BASE_PATH || '/'.
- Frontend: semua URL '/api/...', '/css', '/js', link unduhan, dan manifest memakai prefix dari <meta name="base-path"> yang diisi server
  saat mengirim index.html. Tidak ada URL absolut yang tertinggal (berikan perintah grep untuk memastikannya).
- Contoh konfigurasi Nginx aaPanel untuk location /rapor/ -> proxy ke port aplikasi.

---

## Fitur 11 — Pengujian otomatis & migrasi database berversi

File utama yang terlibat: `package.json`, `server.js`, `src/config/db.js`, `scripts/init-db.js`, `database/schema.sql`.

Tugas:
1. Sistem migrasi sederhana: tabel schema_migrations(version, applied_at), folder database/migrations/NNN_*.sql,
   perintah npm run db:migrate yang menjalankan migrasi yang belum ada secara berurutan dalam transaksi bila memungkinkan.
   Jadikan schema.sql sekarang sebagai 001_initial.sql.
2. Tes API dengan node:test + supertest terhadap database uji (DB_NAME_TEST di .env): login (termasuk vp/bella), hak akses guru vs wali,
   simpan nilai + komentar otomatis, impor Excel nilai, leger, impor JSON aplikasi lama. Perintah: npm run test:api.
3. Refactor server.js agar app bisa diimpor tanpa listen (module.exports = app; listen hanya bila require.main === module).

---

## Fitur S — Pengamanan sebelum dipakai semua guru

File utama yang terlibat: `server.js`, `src/routes/auth.js`, `.env.example`.

Tugas: audit & perkuat keamanan sebelum produksi.
- Checklist: matikan/ubah login hardcode (FIXED_LOGIN), JWT_SECRET kuat, cookie secure di HTTPS, rate limit login berbasis
  express-rate-limit, batasi ukuran upload, header keamanan, validasi input (panjang teks, enum), log percobaan login gagal,
  sesi berakhir saat password diganti (token versi di users.token_version).
- Berikan perubahan kode + daftar langkah di server aaPanel (firewall port 3000 tertutup dari luar, hanya Nginx yang terbuka, backup harian).
