# Struktur Database (RDBMS) — Syafana Rapor

MySQL 8 / MariaDB 10.6+, engine InnoDB, charset `utf8mb4` (wajib untuk teks Arab).
File skema lengkap: `database/schema.sql`. Data awal pengaturan: `database/seed.sql`.

## 1. Diagram relasi (ERD)

```mermaid
erDiagram
    users ||--o{ classes : "wali kelas (homeroom_user_id)"
    users ||--o{ subjects : "guru pengampu (teacher_user_id)"
    users ||--o{ report_records : "terakhir diubah (updated_by)"
    users ||--o{ audit_logs : "pelaku"

    academic_years ||--o{ classes : "punya"
    classes ||--o{ class_students : "berisi"
    students ||--o{ class_students : "terdaftar di"
    classes ||--o{ subjects : "halaman rapor"

    subjects ||--o| subject_comment_templates : "template komentar (1:1)"
    subjects ||--o| sed_settings : "pengaturan SED (1:1)"
    subjects ||--o{ competencies : "baris penilaian"
    students ||--o{ competencies : "surah khusus siswa (Tahfizh)"
    competencies ||--o{ competency_subs : "sub topic"

    subjects ||--o{ report_records : "rapor per siswa"
    students ||--o{ report_records : "rapor per mapel"
    report_records ||--o{ ratings : "nilai"
    competencies ||--o{ ratings : "dinilai"

    users { int id PK; varchar username UK; varchar full_name; enum role "admin|wali|guru"; varchar password_hash; tinyint is_active }
    academic_years { int id PK; varchar name "2026/2027"; tinyint semester; tinyint is_active }
    classes { int id PK; int academic_year_id FK; varchar code "10-1"; varchar name "10.1"; tinyint level; enum layout "G10|G12"; int homeroom_user_id FK; varchar homeroom_name }
    students { int id PK; varchar nis UK; varchar full_name; varchar nickname; enum gender "he|she" }
    class_students { int class_id PK,FK; int student_id PK,FK; smallint roll_no }
    subjects { int id PK; int class_id FK; tinyint page_no; enum kind; varchar title; varchar ar_title; int teacher_user_id FK; varchar teacher_name; varchar gray_text; enum comment_style; tinyint show_ielts }
    subject_comment_templates { int subject_id PK,FK; tinyint is_enabled; text level_a; text level_b; text level_c; text level_d; text strong_text; text weak_text }
    sed_settings { int subject_id PK,FK; varchar place; varchar principal_name; date report_date; tinyint hijri_adjust; varchar hijri_text; varchar masehi_text; tinyint show_promotion }
    competencies { int id PK; int subject_id FK; int student_id FK "NULL=semua"; smallint sort_order; varchar group_title; text topic; text text_ar; text text_en }
    competency_subs { int id PK; int competency_id FK; smallint sort_order; text text }
    report_records { int id PK; int subject_id FK; int student_id FK; tinyint auto_comment; text comment; decimal ielts_listening; smallint sick_days; enum promotion }
    ratings { int id PK; int record_id FK; int competency_id FK; tinyint aspect "0|1|2"; enum grade "A..NA"; decimal score }
    settings { varchar setting_key PK; text setting_value }
    audit_logs { bigint id PK; int user_id FK; varchar action; varchar entity; json detail }
```

## 2. Penjelasan tabel

| Tabel | Isi | Kunci & relasi penting |
|---|---|---|
| `users` | Akun login. Peran: **admin** (semua), **wali** (kelasnya), **guru** (mapel yang diampu) | `username` unik |
| `academic_years` | Tahun ajaran + semester. Hanya satu yang `is_active = 1` | unik (`name`, `semester`) |
| `classes` | Kelas per tahun ajaran (10.1 … 12S2). `layout` G10 = 18 halaman, G12 = 15 halaman | FK `academic_year_id`, FK `homeroom_user_id` → users |
| `students` | Data induk siswa (tetap dari tahun ke tahun) | `nis` unik |
| `class_students` | Siswa mana ada di kelas mana (relasi banyak-ke-banyak) | PK gabungan (`class_id`, `student_id`) |
| `subjects` | Satu mapel di satu kelas = **satu halaman rapor**. `kind`: tahfizh, arabic, islamic, english, general, sed | FK `class_id`, FK `teacher_user_id` |
| `subject_comment_templates` | Template komentar milik guru (opsional) | 1:1 dengan `subjects` |
| `sed_settings` | Tempat, kepala sekolah, tanggal Masehi/Hijriah, tampil PROMOTION | 1:1 dengan `subjects` (kind = sed) |
| `competencies` | Baris tabel penilaian. Urutan `sort_order` = kolom C1, C2, … di Excel | `student_id` NULL = untuk semua siswa; terisi = surah khusus siswa itu (Tahfizh) |
| `competency_subs` | Sub topic (poin-poin) di bawah competency mapel umum | FK `competency_id` |
| `report_records` | Rapor satu siswa di satu mapel: komentar, mode otomatis/manual, nilai IELTS, kehadiran & kenaikan (SED) | unik (`subject_id`, `student_id`) |
| `ratings` | Predikat (A/B/C/D/NA) dan/atau nilai angka per competency. Tahfizh memakai `aspect` 0 = Tahfizh, 1 = Tajwid, 2 = Makhraj | unik (`record_id`, `competency_id`, `aspect`) |
| `settings` | Pengaturan sekolah: footer dokumen, kepala sekolah, batas nilai A/B/C | key–value |
| `audit_logs` | Riwayat login, ubah, impor, ekspor | FK `user_id` |

## 3. Aturan data

* **Hapus berantai (ON DELETE CASCADE):** menghapus kelas → mapel, competency, rapor & nilai ikut terhapus. Menghapus siswa dari kelas (`class_students`) **tidak** menghapus nilainya.
* **Komentar:** bila `report_records.auto_comment = 1`, komentar **tidak disimpan** tetapi dihitung ulang dari nilai setiap kali ditampilkan (sama seperti aplikasi lama). Bila 0, isi kolom `comment` yang dipakai.
* **Nilai angka → predikat:** ≥ 93 A, ≥ 84 B, ≥ 75 C, di bawahnya D (bisa diubah di `settings`: `grade_a_min`, `grade_b_min`, `grade_c_min`).
* **Kunci nilai di API:** `"<competency_id>"`, atau untuk Tahfizh `"<competency_id>#<aspect>"` — sama dengan format `ratings` di file .json aplikasi lama.

## 4. Contoh query

```sql
-- Progres penilaian semua mapel di satu kelas
SELECT s.page_no, s.title, COUNT(DISTINCT rr.student_id) AS sudah_dinilai,
       (SELECT COUNT(*) FROM class_students WHERE class_id = s.class_id) AS jumlah_siswa
FROM subjects s
LEFT JOIN report_records rr ON rr.subject_id = s.id
LEFT JOIN ratings g ON g.record_id = rr.id
WHERE s.class_id = 2
GROUP BY s.id ORDER BY s.page_no;

-- Semua nilai satu siswa
SELECT s.page_no, s.title, c.sort_order AS kode_C, COALESCE(c.topic, c.text_en, c.text_ar) AS competency, g.aspect, g.grade, g.score
FROM report_records rr
JOIN subjects s ON s.id = rr.subject_id
JOIN ratings g ON g.record_id = rr.id
JOIN competencies c ON c.id = g.competency_id
WHERE rr.student_id = 1
ORDER BY s.page_no, c.sort_order, g.aspect;
```
