# Syafana Rapor — Node.js + MySQL (mobile first)

Versi web multi-pengguna dari **Syafana Report Generator**: guru menilai dari HP, komentar rapor terbentuk otomatis (Inggris & Arab), wali kelas mencetak rapor lengkap dan leger. Siap dipasang di **aaPanel**.

## Mulai cepat (lokal)
```bash
cp .env.example .env          # isi DB_* dan JWT_SECRET
npm install
npm run db:init               # buat tabel
npm run db:seed               # admin + tahun ajaran + 12 kelas + mapel bawaan
npm run db:dummy              # (opsional) data dummy sesuai SYAFANA REPORT GENERATOR
npm start                     # http://localhost:3000
```
Masuk dengan **vp / bella** (login sementara, lihat `FIXED_LOGIN` di `.env`).

## Dokumentasi
| File | Isi |
|---|---|
| `docs/01_MODUL_PENGGUNAAN.md` | Panduan langkah demi langkah untuk admin, wali kelas, guru |
| `docs/02_STRUKTUR_DATABASE.md` | ERD, penjelasan tabel & relasi, contoh query |
| `docs/03_DEPLOY_AAPANEL.md` | Instalasi di server aaPanel (Node Project / PM2, SSL, backup) |
| `docs/04_HANDOFF_CHATGPT.md` | Arsitektur, API, konvensi, roadmap |
| `docs/05_PROMPT_CHATGPT.md` | Prompt untuk ChatGPT/Codex yang membaca repo ini langsung |
| `docs/06_SPESIFIKASI_FITUR.md` | Spesifikasi fitur lanjutan (dikerjakan per Pull Request) |
| `docs/07_DATA_DUMMY.md` | Data dummy untuk uji coba + daftar akun guru/wali dummy |
| `AGENTS.md` | Aturan dan konteks untuk AI yang mengerjakan repo ini |
| `database/schema.sql` | Skema MySQL lengkap |

## Fitur
* Login & peran: admin, wali kelas, guru mapel (hak akses per kelas & per mapel)
* 6 jenis halaman rapor: Tahfizh, Arabic, Islamic Studies, English (+IELTS), mapel umum, Social Emotional Development
* Penilaian A/B/C/D/NA dengan tombol besar, simpan otomatis, isi-semua, geser antar siswa
* Komentar otomatis (port 1:1 dari aplikasi lama) + template komentar guru
* Excel: impor daftar siswa, template/impor nilai per mapel, leger kelas
* Impor file `.json` dari aplikasi lama, cadangan `.json`
* Rapor lengkap A4 siap cetak / simpan PDF dari browser
