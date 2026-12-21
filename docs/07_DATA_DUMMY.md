# Data Dummy — uji coba regen.syafana.sch.id

Data dummy dibuat mengikuti isi aplikasi **2627 SYAFANA REPORT GENERATOR**:
competency Tahfizh, Arabic, Islamic Studies, English, Chemistry, dan Social Emotional Development diambil dari preset bawaan aplikasi itu;
mapel lain (Civics, Biology, Physics, History, Bahasa Indonesia, Mathematics, Music, Arts, IT, PE, Economics, Sociology, Geography)
diberi contoh competency tingkat SMA dengan format yang sama. **Semua nama siswa dan guru fiktif.**

## Perintah

```bash
npm run db:dummy                            # semua 12 kelas, 12 siswa per kelas
npm run db:dummy -- --students=20           # jumlah siswa per kelas (maks. 40)
npm run db:dummy -- --classes=10-1,11A1     # hanya kelas tertentu (kode kelas)
npm run db:dummy:reset                      # hapus SEMUA data dummy (siswa + akun dummy + nilainya)
```
Perintah bisa dijalankan berulang kali; hasilnya selalu sama (acak dengan seed tetap).
Password semua akun guru/wali dummy: nilai `DUMMY_PASSWORD` di `.env` (bawaan: `guru12345`).

> ⚠️ Jalankan hanya di database uji. Competency mapel di kelas yang diisi **diganti** dengan contoh, dan nilai lama mapel itu terhapus.
> Sebelum dipakai untuk rapor asli, jalankan `npm run db:dummy:reset`, lalu isi competency asli.

## Isi data
| Bagian | Isi |
|---|---|
| Kelas | 12 kelas tahun ajaran aktif (10.1–10.4 = 18 halaman, 11A1–12S2 = 15 halaman), masing-masing dengan wali kelas |
| Siswa | 12 per kelas (bergantian siswi/siswa), NIS dummy **9 + kode kelas 2 digit + urut 3 digit**, mis. `9010001` |
| Nilai | Semua competency dinilai A/B/C/D dengan 4 profil siswa (sangat baik, baik, cukup, perlu bimbingan). Mapel umum & English juga punya nilai angka 62–99 (dipakai leger) |
| Komentar | Otomatis dari mesin komentar; siswa no. 2 di **Bahasa Indonesia** memakai komentar manual |
| Template komentar | Aktif di **CHEMISTRY kelas 10.1** (contoh template bawaan) |
| Tahfizh | 5 surah (At Tahrim … Al Jumu’ah), 3 aspek. Siswa no. 3 tiap kelas punya **daftar surah sendiri** (Al Mulk, Al Qalam) dan guru Tahfizh sendiri |
| English | Tabel IELTS: Listening/Reading/Writing/Speaking 4.5–7.5, Overall dihitung otomatis |
| SED | Kehadiran (sakit/izin/alpa), Promoted, tanggal 18 Desember 2026 = Rajab 10th, 1448 H, kepala sekolah dari Pengaturan |
| Progres | Siswa terakhir tiap kelas **belum dinilai** di MATHEMATICS, HISTORY, GEOGRAPHY, ARTS (agar progres & leger terlihat belum lengkap) |

## Akun dummy
| Username | Nama | Peran | Mapel / kelas |
|---|---|---|---|
| `vp` | Vice Principal | admin | semua (password `bella`) |
| `ust.hafidz` | Ust. Hafidz Maulana, S.Ag. | guru | TAHFIZH (semua kelas yang punya mapel ini) |
| `ust.fauzan` | Ust. Fauzan Hakim, Lc. | guru | ARABIC (semua kelas yang punya mapel ini) |
| `ust.rahman` | Ust. Abdul Rahman, M.Pd.I. | guru | ISLAMIC STUDIES (semua kelas yang punya mapel ini) |
| `bu.ratna` | Ratna Wulandari, S.Pd. | guru | CIVICS (semua kelas yang punya mapel ini) |
| `bu.sari` | Sari Pratiwi, S.Si. | guru | CHEMISTRY (semua kelas yang punya mapel ini) |
| `bu.melati` | Melati Kusuma, S.Pd. | guru | BIOLOGY (semua kelas yang punya mapel ini) |
| `pak.dimas` | Dimas Prasetyo, S.Pd. | guru | PHYSICS (semua kelas yang punya mapel ini) |
| `pak.yusuf` | Yusuf Hidayat, S.Pd. | guru | HISTORY (semua kelas yang punya mapel ini) |
| `bu.nisa` | Khairunnisa, S.Pd. | guru | BAHASA INDONESIA (semua kelas yang punya mapel ini) |
| `ms.amanda` | Amanda Putri, S.S. | guru | ENGLISH (semua kelas yang punya mapel ini) |
| `pak.rizal` | Rizal Firmansyah, S.Pd. | guru | MATHEMATICS (semua kelas yang punya mapel ini) |
| `pak.galih` | Galih Saputra, S.Sn. | guru | MUSIC (semua kelas yang punya mapel ini) |
| `bu.laras` | Larasati Dewi, S.Sn. | guru | ARTS (semua kelas yang punya mapel ini) |
| `pak.arif` | Arif Nugroho, S.Kom. | guru | INFORMATION AND TECHNOLOGY (semua kelas yang punya mapel ini) |
| `pak.bayu` | Bayu Aditya, S.Or. | guru | PHYSICAL EDUCATION (semua kelas yang punya mapel ini) |
| `bu.intan` | Intan Permata, S.E. | guru | ECONOMICS (semua kelas yang punya mapel ini) |
| `bu.fitri` | Fitri Handayani, S.Sos. | guru | SOCIOLOGY (semua kelas yang punya mapel ini) |
| `pak.hendra` | Hendra Gunawan, S.Pd. | guru | GEOGRAPHY (semua kelas yang punya mapel ini) |
| `wali.101` | Nurul Hidayah, S.Pd. | wali | Kelas 10.1 (+ halaman Social Emotional Development) |
| `wali.102` | Ahmad Fadli, S.Pd. | wali | Kelas 10.2 (+ halaman Social Emotional Development) |
| `wali.103` | Siti Aminah, S.Pd. | wali | Kelas 10.3 (+ halaman Social Emotional Development) |
| `wali.104` | Rina Marlina, S.Pd. | wali | Kelas 10.4 (+ halaman Social Emotional Development) |
| `wali.11a1` | Fajar Ramadhan, S.Si. | wali | Kelas 11A1 (+ halaman Social Emotional Development) |
| `wali.11a2` | Dewi Anggraini, S.Pd. | wali | Kelas 11A2 (+ halaman Social Emotional Development) |
| `wali.11s1` | Hasan Basri, S.Pd. | wali | Kelas 11S1 (+ halaman Social Emotional Development) |
| `wali.11s2` | Lestari Wahyuni, S.E. | wali | Kelas 11S2 (+ halaman Social Emotional Development) |
| `wali.12a1` | Irfan Maulana, S.Pd. | wali | Kelas 12A1 (+ halaman Social Emotional Development) |
| `wali.12a2` | Yuliana Sari, S.Pd. | wali | Kelas 12A2 (+ halaman Social Emotional Development) |
| `wali.12s1` | Agus Setiawan, S.Pd. | wali | Kelas 12S1 (+ halaman Social Emotional Development) |
| `wali.12s2` | Maya Safitri, S.Sos. | wali | Kelas 12S2 (+ halaman Social Emotional Development) |

## Skenario uji yang disarankan
1. Masuk sebagai `vp` → buka Kelas 10.1 → tab **Rapor & leger** → buka rapor siswa no. 3 (surah khusus Tahfizh) → **Cetak / PDF**.
2. Masuk sebagai `bu.sari` (guru Chemistry) → hanya mapel CHEMISTRY yang muncul → ubah nilai → komentar berubah otomatis.
3. Masuk sebagai `wali.101` → kelola siswa, isi SED, unduh **Leger kelas**.
4. Coba akses mapel lain sebagai guru → harus ditolak.
