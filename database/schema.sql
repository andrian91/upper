-- =====================================================================
--  SYAFANA REPORT GENERATOR — skema database MySQL 8 / MariaDB 10.6+
--  Charset utf8mb4 (wajib: teks Arab, tanda kutip miring, dll.)
--  Jalankan:  mysql -u USER -p NAMA_DB < database/schema.sql
-- =====================================================================
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ---------------------------------------------------------------------
-- 1. PENGGUNA & HAK AKSES
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(60)  NOT NULL UNIQUE,
  full_name     VARCHAR(150) NOT NULL,
  email         VARCHAR(150) NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('admin','wali','guru') NOT NULL DEFAULT 'guru',
  is_active     TINYINT(1)   NOT NULL DEFAULT 1,
  last_login_at DATETIME     NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2. TAHUN AJARAN & KELAS
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS academic_years (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(20) NOT NULL,                -- contoh: 2026/2027
  semester    TINYINT UNSIGNED NOT NULL DEFAULT 1, -- 1 atau 2
  is_active   TINYINT(1) NOT NULL DEFAULT 0,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_year_sem (name, semester)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS classes (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  academic_year_id INT UNSIGNED NOT NULL,
  code             VARCHAR(20)  NOT NULL,           -- contoh: 10-1, 11A1
  name             VARCHAR(30)  NOT NULL,           -- contoh: 10.1
  level            TINYINT UNSIGNED NOT NULL,       -- 10 / 11 / 12
  layout           ENUM('G10','G12') NOT NULL,      -- G10 = 18 hal, G12 = 15 hal (G11-G12)
  homeroom_user_id INT UNSIGNED NULL,               -- akun wali kelas
  homeroom_name    VARCHAR(150) NULL,               -- nama wali kelas yang tercetak
  created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_class (academic_year_id, code),
  CONSTRAINT fk_class_year FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE CASCADE,
  CONSTRAINT fk_class_homeroom FOREIGN KEY (homeroom_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 3. SISWA (data induk) & KEANGGOTAAN KELAS
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS students (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nis        VARCHAR(30)  NULL UNIQUE,
  full_name  VARCHAR(150) NOT NULL,
  nickname   VARCHAR(60)  NULL,
  gender     ENUM('he','she') NULL,                 -- he = siswa (L), she = siswi (P)
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_student_name (full_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS class_students (
  class_id   INT UNSIGNED NOT NULL,
  student_id INT UNSIGNED NOT NULL,
  roll_no    SMALLINT UNSIGNED NULL,                -- nomor urut absen
  PRIMARY KEY (class_id, student_id),
  KEY idx_cs_student (student_id),
  CONSTRAINT fk_cs_class   FOREIGN KEY (class_id)   REFERENCES classes(id)  ON DELETE CASCADE,
  CONSTRAINT fk_cs_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 4. MATA PELAJARAN (per kelas = satu halaman rapor)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS subjects (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  class_id        INT UNSIGNED NOT NULL,
  page_no         TINYINT UNSIGNED NULL,            -- halaman di rapor lengkap
  kind            ENUM('tahfizh','arabic','islamic','english','general','sed') NOT NULL DEFAULT 'general',
  title           VARCHAR(120) NOT NULL,            -- CHEMISTRY, ENGLISH, ...
  ar_title        VARCHAR(120) NULL,                -- judul Arab (Tahfizh/Arabic/Islamic)
  teacher_user_id INT UNSIGNED NULL,                -- akun guru pengampu
  teacher_name    VARCHAR(150) NULL,                -- nama yang tercetak di rapor
  gray_text       VARCHAR(200) NULL,                -- "Students are able to:"
  gray_text_ar    VARCHAR(200) NULL,
  comment_style   ENUM('verb','topic') NOT NULL DEFAULT 'verb',
  show_ielts      TINYINT(1) NOT NULL DEFAULT 0,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_subject_class (class_id, page_no),
  KEY idx_subject_teacher (teacher_user_id),
  CONSTRAINT fk_subject_class   FOREIGN KEY (class_id)        REFERENCES classes(id) ON DELETE CASCADE,
  CONSTRAINT fk_subject_teacher FOREIGN KEY (teacher_user_id) REFERENCES users(id)   ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Template komentar milik guru (opsional, 1:1 dengan subjects)
CREATE TABLE IF NOT EXISTS subject_comment_templates (
  subject_id   INT UNSIGNED PRIMARY KEY,
  is_enabled   TINYINT(1) NOT NULL DEFAULT 0,
  level_a      TEXT NULL,
  level_b      TEXT NULL,
  level_c      TEXT NULL,
  level_d      TEXT NULL,
  strong_text  TEXT NULL,                           -- {kalimat_kuat}
  weak_text    TEXT NULL,                           -- {kalimat_lemah}
  updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_tpl_subject FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Pengaturan halaman Social Emotional Development (1:1 dengan subjects kind='sed')
CREATE TABLE IF NOT EXISTS sed_settings (
  subject_id      INT UNSIGNED PRIMARY KEY,
  place           VARCHAR(80)  NULL DEFAULT 'Tangerang',
  principal_name  VARCHAR(150) NULL,
  report_date     DATE NULL,
  hijri_adjust    TINYINT NOT NULL DEFAULT 1,       -- koreksi Hijriah -2..+2
  hijri_text      VARCHAR(60) NULL,                 -- "Rajab 10th, 1448 H"
  masehi_text     VARCHAR(60) NULL,                 -- "December 18th, 2026 M"
  show_promotion  TINYINT(1) NOT NULL DEFAULT 1,
  CONSTRAINT fk_sed_subject FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 5. KOMPETENSI (baris tabel penilaian)
--    student_id NULL  = berlaku untuk semua siswa di mapel itu
--    student_id terisi = daftar surah khusus siswa itu (Tahfizh)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS competencies (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  subject_id  INT UNSIGNED NOT NULL,
  student_id  INT UNSIGNED NULL,
  sort_order  SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  group_title VARCHAR(255) NULL,                    -- judul bagian (memulai tabel baru)
  topic       TEXT NULL,                            -- mapel umum / English / SED
  text_ar     TEXT NULL,                            -- baris Arab (Tahfizh/Arabic/Islamic)
  text_en     TEXT NULL,                            -- baris Inggris pendamping
  KEY idx_comp_subject (subject_id, student_id, sort_order),
  CONSTRAINT fk_comp_subject FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  CONSTRAINT fk_comp_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS competency_subs (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  competency_id INT UNSIGNED NOT NULL,
  sort_order    SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  text          TEXT NOT NULL,
  KEY idx_sub_comp (competency_id, sort_order),
  CONSTRAINT fk_sub_comp FOREIGN KEY (competency_id) REFERENCES competencies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 6. RAPOR PER SISWA PER MAPEL + NILAI
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS report_records (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  subject_id       INT UNSIGNED NOT NULL,
  student_id       INT UNSIGNED NOT NULL,
  auto_comment     TINYINT(1) NOT NULL DEFAULT 1,   -- 1 = komentar dibuat ulang dari nilai
  comment          TEXT NULL,                       -- dipakai bila auto_comment = 0
  teacher_override VARCHAR(150) NULL,               -- nama guru khusus siswa ini (Tahfizh)
  -- English: nilai IELTS practice
  ielts_listening  DECIMAL(3,1) NULL,
  ielts_reading    DECIMAL(3,1) NULL,
  ielts_writing    DECIMAL(3,1) NULL,
  ielts_speaking   DECIMAL(3,1) NULL,
  ielts_overall    DECIMAL(3,1) NULL,               -- NULL = dihitung otomatis
  -- Social Emotional Development: kehadiran & kenaikan
  sick_days        SMALLINT UNSIGNED NULL,
  permission_days  SMALLINT UNSIGNED NULL,
  absent_days      SMALLINT UNSIGNED NULL,
  promotion        ENUM('yes','no') NULL,
  updated_by       INT UNSIGNED NULL,
  updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_record (subject_id, student_id),
  KEY idx_record_student (student_id),
  CONSTRAINT fk_rec_subject FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  CONSTRAINT fk_rec_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_rec_user    FOREIGN KEY (updated_by) REFERENCES users(id)    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- aspect: 0 untuk semua mapel; Tahfizh memakai 0=Tahfizh, 1=Tajwid, 2=Makhraj
CREATE TABLE IF NOT EXISTS ratings (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  record_id     INT UNSIGNED NOT NULL,
  competency_id INT UNSIGNED NOT NULL,
  aspect        TINYINT UNSIGNED NOT NULL DEFAULT 0,
  grade         ENUM('A','B','C','D','NA') NULL,
  score         DECIMAL(5,2) NULL,                  -- nilai angka 0–100 (opsional, dari Excel)
  UNIQUE KEY uq_rating (record_id, competency_id, aspect),
  KEY idx_rating_comp (competency_id),
  CONSTRAINT fk_rating_record FOREIGN KEY (record_id)     REFERENCES report_records(id) ON DELETE CASCADE,
  CONSTRAINT fk_rating_comp   FOREIGN KEY (competency_id) REFERENCES competencies(id)   ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 7. PENGATURAN SEKOLAH & LOG
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS settings (
  setting_key   VARCHAR(60) PRIMARY KEY,
  setting_value TEXT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_logs (
  id         BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED NULL,
  action     VARCHAR(40)  NOT NULL,                 -- create / update / delete / import / export / login
  entity     VARCHAR(40)  NOT NULL,                 -- subject / student / record / ...
  entity_id  VARCHAR(40)  NULL,
  detail     JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_log_user (user_id, created_at),
  CONSTRAINT fk_log_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
