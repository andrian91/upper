# Modul Cara Penggunaan — Syafana Rapor (versi web, Node.js + MySQL)

Aplikasi ini adalah versi server dari **Syafana Report Generator**. Semua guru membuka **satu alamat web** dari HP atau laptop, masuk dengan akunnya, lalu mengisi nilai. Data tersimpan di database sekolah, jadi tidak perlu lagi kirim-kirim file .json.

Ada tiga peran:

| Peran | Bisa apa |
|---|---|
| **Admin** (wakasek / operator) | Membuat akun guru, menetapkan wali kelas, membuka tahun ajaran, mengatur footer & kepala sekolah, melihat semua kelas |
| **Wali kelas** | Mengisi daftar siswa, menetapkan guru tiap mapel, mengisi Social Emotional Development, melihat & mencetak rapor lengkap, mengunduh leger |
| **Guru mapel** | Mengisi competency, nilai, dan komentar **mapel yang diampu** saja |

---

## BAGIAN A — ADMIN (dilakukan sekali di awal semester)

### Langkah A1. Masuk pertama kali
1. Buka alamat aplikasi (mis. `https://rapor.sekolah.sch.id`).
2. Masuk dengan akun admin yang dibuat saat instalasi (lihat `docs/03_DEPLOY_AAPANEL.md`).
3. Buka **Akun → Ganti password**, ganti password bawaan.

### Langkah A2. Atur data sekolah
1. Menu **Admin → Pengaturan**.
2. Isi: nama sekolah, *Document No.*, *Issued Date*, *Revision No.* (tercetak di footer tiap halaman), nama kepala sekolah, tempat tanda tangan, batas nilai A/B/C.
3. Tekan **Simpan**.

### Langkah A3. Buat akun guru
1. **Admin → Pengguna → + Pengguna baru**.
2. Isi username (mis. `rina.kimia`), nama lengkap, peran (**Guru** atau **Wali kelas**), password awal minimal 8 karakter.
3. Bagikan username & password awal ke guru; minta mereka menggantinya di menu **Akun**.
4. Guru yang juga wali kelas cukup diberi peran **Wali kelas** (ia tetap bisa mengajar mapel).

### Langkah A4. Tetapkan wali kelas
1. **Admin → Kelas & wali**, ketuk kelas (mis. 10.1).
2. Pilih **akun wali kelas** dan isi **nama wali kelas yang tercetak** di rapor.
3. Bila ada mapel bawaan yang hilang, tekan **Lengkapi mapel bawaan kelas ini**.

### Langkah A5. Tahun ajaran / semester baru
1. **Admin → Tahun ajaran → + Tahun ajaran / semester baru**.
2. Isi `2026/2027`, semester 1 atau 2, centang **Jadikan aktif** dan **Buat 12 kelas & mapel bawaan**.
3. Data semester lama tetap tersimpan; aplikasi hanya menampilkan tahun ajaran yang aktif.

---

## BAGIAN B — WALI KELAS

### Langkah B1. Isi daftar siswa (wajib paling awal)
Daftar siswa dipakai bersama oleh semua mapel, jadi isi ini **sebelum** guru mapel mulai menilai.

**Cara 1 — Impor Excel (disarankan)**
1. Beranda → ketuk kelas Anda → tab **Siswa**.
2. Tekan **⬇ Template**, isi kolom: `NIS | Nama lengkap | Nickname | L/P`.
3. Tekan **⬆ Impor Excel**, pilih file tadi.
4. Impor ulang aman: siswa dicocokkan lewat **NIS**, jadi hanya datanya yang diperbarui.

**Cara 2 — Tempel banyak nama**: tekan **Tempel banyak**, satu siswa per baris `NIS | Nama | Nickname | L/P`.

**Cara 3 — Satu per satu**: tekan **+ Siswa**.

> *Nickname* dipakai di kalimat komentar. *L/P* menentukan kata ganti (He/She, الطالب/الطالبة).

### Langkah B2. Tetapkan guru pengampu tiap mapel
1. Tab **Mapel** → ketuk mapel (mis. CHEMISTRY) → tab **Pengaturan**.
2. Pilih **Akun guru pengampu** dan isi **Teacher’s name** yang tercetak.
3. **Simpan pengaturan**. Mulai saat itu mapel muncul di beranda guru tersebut.

### Langkah B3. Pindahkan data dari aplikasi lama (opsional)
Bila nilai sudah sempat diisi di aplikasi artifact lama:
1. Di aplikasi lama, tekan **Simpan data (.json)** untuk kelas itu.
2. Di aplikasi baru: kelas → tab **Rapor & leger → ⬆ Impor .json aplikasi lama**, pilih file tersebut.
3. Siswa dicocokkan lewat NIS, mapel lewat nomor halaman. Competency, nilai, komentar, template, kehadiran ikut pindah.

### Langkah B4. Isi Social Emotional Development (halaman terakhir)
1. Tab **Mapel** → **SOCIAL EMOTIONAL DEVELOPMENT** → **Pengaturan**: isi nama kepala sekolah, tempat, **tanggal rapor** (tanggal Masehi & Hijriah terisi otomatis; pakai **Koreksi Hijriah** bila beda dengan kalender sekolah). Matikan **PROMOTION** untuk semester 1.
2. Tab **Nilai siswa** → ketuk siswa → nilai tiap sikap (A–NA), isi **Sakit / Izin / Alpa** dan **Promotion**. Rekomendasi tersusun otomatis.

### Langkah B5. Cek & cetak rapor lengkap
1. Kelas → tab **Rapor & leger** → ketuk nama siswa.
2. Semua halaman tampil berurutan (18 halaman kelas 10, 15 halaman kelas 11–12). Pakai ◀ ▶ untuk pindah siswa.
3. Tekan **🖨 Cetak / PDF** → pilih **Simpan sebagai PDF**, ukuran **A4**, margin **Tidak ada / None**, centang **Grafik latar** agar baris abu-abu ikut tercetak.

### Langkah B6. Leger & cadangan
* **⬇ Leger kelas (Excel)**: sheet *Leger* (nilai & predikat tiap mapel, rata-rata, kehadiran, kenaikan) dan sheet *Detail* (nilai per competency).
* **⬇ Cadangan .json**: salinan data kelas dalam format aplikasi lama (bisa dibuka lagi di aplikasi lama atau diimpor ulang).

---

## BAGIAN C — GURU MAPEL

### Langkah C1. Masuk & pilih mapel
1. Masuk dengan akun Anda. Beranda menampilkan **Mapel yang saya ampu** beserta progresnya.
2. Ketuk mapel. Bila mapel tidak muncul, minta wali kelas menetapkan Anda sebagai guru pengampu (Langkah B2).

### Langkah C2. Isi competency (sekali per semester)
1. Tab **Competency**.
2. Setiap baris = satu competency; urutannya menjadi kode **C1, C2, …** di Excel.
   * Mapel umum / English: **Topic** + **Sub topic** (satu per baris). *Judul bagian* (opsional) memulai tabel baru di rapor.
   * Arabic / Islamic: baris **Arab** + baris **English**.
   * Tahfizh: **nama surah (Arab)** + keterangan (mis. `QS. At Tahrim: 1 – 12`).
3. Tombol ↑ ↓ memindah urutan, **+** menyisipkan di bawahnya, ✕ menghapus.
4. **Simpan competencies**. Mengubah teks tidak menghapus nilai.
5. Mengajar mapel yang sama di beberapa kelas? Tekan **Pakai juga di kelas lain** untuk menyalinnya ke kelas setingkat.

### Langkah C3. Atur pengaturan mapel
Tab **Pengaturan**: judul, judul Arab, nama guru tercetak, teks baris abu-abu, gaya komentar, dan (English) tabel IELTS.

### Langkah C4. Menilai siswa (dari HP)
1. Tab **Nilai siswa** → ketuk siswa pertama.
2. Ketuk **A / B / C / D / NA** di setiap competency. Ketuk lagi tombol yang sama untuk mengosongkan.
   * Tahfizh: tiga baris tombol per surah — **Tahfizh, Tajwid, Makhraj**.
   * Mapel umum: boleh isi **nilai angka** (opsional) — dipakai untuk leger.
   * English: isi nilai IELTS (Overall dihitung otomatis bila dikosongkan).
3. **Isi semua: A/B/C/D** mengisi semua competency sekaligus, lalu ubah yang berbeda.
4. Nilai **tersimpan otomatis** (lihat tulisan *Tersimpan ✓* di bawah komentar).
5. Pindah siswa dengan tombol **▶ / ◀** atau **geser layar ke kiri/kanan**.

### Langkah C5. Komentar
* Komentar dibuat **otomatis** dari nilai (bahasa Inggris untuk mapel umum, bahasa Arab untuk Arabic/Islamic/Tahfizh).
* Mengetik langsung di kotak komentar akan mematikan mode otomatis untuk siswa itu.
* **↻ Buat ulang komentar** mengembalikan ke komentar otomatis.

### Langkah C6. Template komentar sendiri (opsional)
1. Tab **Template komentar**, centang **Pakai template saya**.
2. Tulis kalimat untuk capaian A, B, C, D. Ketuk kode untuk menyisipkan: `{nama}`, `{mapel}`, `{Dia}`, `{kuat}`, `{lemah}`, `{kalimat_kuat}`, `{kalimat_lemah}`, `{L/P:laki|perempuan}`, dll.
3. Tulis beberapa variasi dipisah baris `---` agar komentar antarsiswa tidak sama persis.
4. **Isi contoh** memberi contoh siap pakai. **Terapkan ke semua siswa** menimpa komentar manual.

### Langkah C7. Isi nilai lewat Excel (alternatif)
1. Tab **Excel → ⬇ Unduh template / ekspor**.
2. Isi kolom C1, C2, … dengan angka 0–100 atau huruf A/B/C/D/NA (Tahfizh: kolom `C1 Tahfizh`, `C1 Tajwid`, `C1 Makhraj`, …).
3. **⬆ Impor nilai Excel**. Siswa dicocokkan lewat NIS, lalu nama. Nama yang tidak ditemukan ditampilkan.

### Langkah C8. Cek hasil
Di layar penilaian tekan **👁 Lihat rapor siswa ini** untuk melihat halaman mapel Anda seperti tercetak.

---

## Tanya-jawab singkat
* **Lupa password?** Minta admin mengisi password baru di menu Admin → Pengguna.
* **Dua guru membuka mapel yang sama bersamaan?** Penyimpanan per siswa per competency, jadi aman; yang terakhir menyimpan nilai yang sama akan berlaku.
* **Siswa pindah kelas?** Wali kelas lama: Siswa → ✎ → *Keluarkan dari kelas*. Wali kelas baru menambahkannya dengan NIS yang sama — data induk siswa tidak dobel.
* **Ingin memasang di layar HP seperti aplikasi?** Buka di Chrome → menu ⋮ → *Tambahkan ke layar utama*.
