# HANDOFF — konteks untuk AI / developer berikutnya (ChatGPT, Claude, dll.)

> Tempelkan file ini **beserta** file yang relevan ke ChatGPT, lalu tulis permintaan Anda.
> Contoh: *"Ini proyek Syafana Rapor. Baca HANDOFF ini dan file src/routes/subjects.js. Tambahkan fitur X."*

## 1. Ringkasan proyek
Aplikasi rapor sekolah (SMA, kurikulum nasional + program Islamic/Cambridge-style). Port dari aplikasi HTML satu file ("2627 SYAFANA REPORT GENERATOR", artifact Claude) menjadi **Node.js + Express + MySQL**, **mobile first**, dipasang di **aaPanel**.

* Satu mapel di satu kelas = satu halaman rapor. Kelas 10 = 18 halaman (layout `G10`), kelas 11–12 = 15 halaman (`G12`).
* Jenis mapel (`kind`): `tahfizh` (3 aspek Tahfizh/Tajwid/Makhraj, nilai A–D), `arabic` & `islamic` (dua bahasa Arab+English), `english` (+ tabel IELTS), `general`, `sed` (Social Emotional Development: rekomendasi, kehadiran, promotion, tanda tangan).
* Predikat: A, B, C, D, NA. Komentar dibuat otomatis dari predikat (mesin di `src/services/comment.js`, logika & kalimat **identik** dengan artifact).

## 2. Teknologi
| Lapisan | Pilihan |
|---|---|
| Server | Node.js ≥ 18, Express 4, mysql2/promise (pool), JWT di cookie httpOnly `sy_token`, bcryptjs, multer (upload ke memori), exceljs, helmet (CSP: hanya script `'self'`) |
| Database | MySQL 8 / MariaDB 10.6+, utf8mb4, InnoDB, FK + ON DELETE CASCADE |
| Frontend | Vanilla JS tanpa build step. SPA dengan hash router. **Tidak boleh ada inline script / onclick** (CSP) — pakai `data-act` + event delegation |
| Cetak | HTML + CSS A4 (`public/js/report.js`, `public/css/report.css`) → `window.print()` |

## 3. Struktur folder
```
server.js                  entry Express, mount semua route, error handler
src/config/db.js           pool MySQL + helper q(), one(), tx()
src/middleware/auth.js     requireAuth, requireRole, classAccess(), subjectAccess()
src/routes/auth.js         /api/auth  login, logout, me, change-password
src/routes/admin.js        /api/admin users, years, classes (wali), settings, logs  [admin saja]
src/routes/classes.js      /api/classes  daftar kelas, detail, siswa (CRUD, impor Excel, template)
src/routes/subjects.js     /api/subjects pengaturan, competency, nilai per siswa, isi-semua, Excel, salin ke kelas lain
src/routes/reports.js      /api/reports  rapor lengkap siswa, leger.xlsx, backup.json, import-json (aplikasi lama)
src/services/comment.js    MESIN KOMENTAR (port 1:1 dari artifact) + ieltsOverall, gradeFromScore, subjectSummary
src/services/presets.js    daftar kelas, susunan mapel per kelas, competency awal, contoh template
src/services/reportData.js konversi baris DB <-> objek mesin; saveRecord, saveCompetencies, saveSubjectSettings
src/services/excel.js      template/impor nilai, impor siswa, leger
src/services/seeder.js     membuat kelas & mapel bawaan
public/index.html          shell SPA
public/js/api.js           fetch wrapper + helper (esc, toast, debounce)
public/js/app.js           semua layar (router di bagian bawah)
public/js/report.js        render halaman rapor A4
database/schema.sql        skema lengkap   database/seed.sql  pengaturan awal
scripts/init-db.js seed.js test-comment.js
docs/                      modul penggunaan, ERD, deploy aaPanel, handoff ini
```

## 4. Bentuk data mesin komentar (penting)
```js
subject = { id, kind, title, arTitle, style:'verb'|'topic', comps:[{id, group, topic, subs:[], ar, en}], ctpl:{on,A,B,C,D,kuat,lemah}|null }
student = { name, nick, gender:'he'|'she'|'' }
rec     = { ratings:{ "<compId>":"A" , "<compId>#<aspect>":"B" (tahfizh) }, scores:{ key:number }, auto:true|false, comment, comps? (surah khusus siswa) }
E.commentOf(subject, student, rec)   // komentar yang tercetak
```
`reportData.loadSubject()` + `loadRecords()` menghasilkan bentuk ini dari DB. Kunci nilai di API memakai format yang sama.

## 5. Daftar endpoint API
| Method & path | Fungsi | Akses |
|---|---|---|
| POST `/api/auth/login` `{username,password}` | masuk, set cookie | publik |
| GET `/api/auth/me` · POST `/logout` · POST `/change-password` | | login |
| GET `/api/classes` | kelas tahun ajaran aktif yang boleh dilihat | login |
| GET `/api/classes/my-subjects` | mapel yang diampu + progres | login |
| GET `/api/classes/:id` | kelas + siswa + mapel (+ `canEdit`) | wali/guru kelas itu |
| POST `/api/classes/:id/subjects` | tambah mapel | wali/admin |
| POST `/api/classes/:id/students` (objek atau array) · PUT/DELETE `/students/:sid` | kelola siswa | wali/admin |
| POST `/api/classes/:id/students/import` (multipart `file`) · GET `/students/template.xlsx` | Excel siswa | wali/admin |
| GET/PUT/DELETE `/api/subjects/:id` | detail (siswa + progres) / ubah pengaturan, `ctpl`, `sed` / hapus | baca: kelas; ubah: guru pengampu/wali/admin |
| PUT `/api/subjects/:id/competencies` `{comps:[…]}` (`?student=ID` untuk surah khusus) | simpan competency | edit |
| GET `/api/subjects/:id/copy-targets` · POST `/copy` `{what:'comps'|'ctpl', targets:[id]}` | salin ke kelas setingkat | edit |
| GET/PUT `/api/subjects/:id/records/:sid` `{ratings,scores,auto,comment,teacher,x}` | nilai 1 siswa (jawaban sudah berisi komentar) | edit |
| POST `/api/subjects/:id/records/:sid/fill` `{grade}` · POST `/reset-comments` | isi semua / komentar kembali otomatis | edit |
| GET/POST `/api/subjects/:id/excel` | template-ekspor / impor nilai | edit |
| GET `/api/reports/class/:id/student/:sid` | rapor lengkap siap render | kelas |
| GET `/api/reports/class/:id/leger.xlsx` · `/backup.json` · POST `/import-json` | leger, cadangan, impor aplikasi lama | wali/admin |
| `/api/admin/*` | users, years, classes/:id, settings, logs | admin |
| GET `/api/teachers` | daftar akun untuk dipilih sebagai guru | admin/wali |

## 6. Konvensi
* Bahasa UI & pesan error: **Bahasa Indonesia**. Teks rapor: Inggris/Arab sesuai template sekolah.
* Semua query memakai placeholder `?` (anti SQL injection). Transaksi lewat `tx(async conn => …)`.
* Error: lempar `bad()`, `forbidden()`, `notFound()` dari `src/utils/http.js`; bungkus handler dengan `wrap()`.
* Aksi penting dicatat dengan `audit(userId, action, entity, id, detail)`.
* Frontend: setiap layar = fungsi `viewX()` yang memanggil `shell(title, sub, html, {back})`, lalu bind event lewat `main().onclick` + `data-act`.
* Jangan menyimpan komentar otomatis ke DB; selalu dihitung ulang (`auto_comment = 1`).

## 7. Status & ROADMAP (lanjutkan dari sini)
Sudah jalan & diuji (MariaDB 10.11, Node 22): login/peran, 12 kelas & 192 mapel bawaan, CRUD siswa + impor Excel, competency editor, penilaian mobile (autosave, isi-semua, geser antar siswa), komentar otomatis 4 bahasa/jenis + template guru, IELTS, SED (tanggal Masehi/Hijriah otomatis), impor/ekspor Excel nilai, leger, cadangan & impor .json aplikasi lama, rapor lengkap cetak HTML→PDF, hak akses guru/wali/admin, log.

Belum (urutan prioritas yang disarankan):
1. **Ekspor Word (.docx) & PDF server-side identik template.** Artifact asli punya mesin tata letak sendiri: `CORE 2` (fungsi `blocksGeneral`, `blocksBilingual`, `blocksTahfizh`, `blocksSed` → model blok/tabel dalam satuan point) dan `CORE 3` (`layoutPara`, `layoutTable`, `paginate`, `fittedBlocks` — mengecilkan font agar 1 mapel = 1 halaman, `buildDocx` dengan template `MASTER_SYAFANA_REPORT` ter-embed base64, `pagesToPdf`). Langkah: port CORE 2 ke `src/services/layout.js`, ganti pengukuran teks canvas dengan `@napi-rs/canvas` atau `pdfkit` font metrics, lalu endpoint `GET /api/reports/class/:id/student/:sid.pdf|.docx` dan ZIP semua siswa (`archiver`). Nama file = NIS.
2. **Kirim ke Google Drive** per siswa (folder "NIS-NAMA"): Google Drive API service account atau Apps Script Web App seperti di artifact.
3. Tinjau & edit komentar semua siswa dalam satu layar (dialog "Tinjau & edit komentar" di artifact).
4. Halaman PWA offline (service worker) + antrian simpan saat sinyal hilang.
5. Rekap progres per guru untuk admin (siapa belum selesai menilai).
6. Unit test API (supertest) + migrasi DB berversi.

Prompt contoh untuk ChatGPT:
> "Berikut HANDOFF, `src/services/reportData.js`, dan potongan fungsi `blocksGeneral`…`paginate` dari artifact. Buatkan `src/services/layout.js` dan endpoint PDF per siswa memakai pdfkit, A4, margin kiri 28.35pt kanan 37.35pt, satu mapel = satu halaman, footer 'Document No. … Page x of y'."
