-- Data awal pengaturan sekolah (boleh diubah lewat menu Admin > Pengaturan)
SET NAMES utf8mb4;
INSERT INTO settings (setting_key, setting_value) VALUES
  ('school_name',     'SMA Syafana Islamic School'),
  ('footer_doc_no',   'Syafana-FR-PC-USC-022'),
  ('footer_issued',   '29 July 2016'),
  ('footer_revision', 'Edition II/00'),
  ('principal_name',  'Sainur Rahim, M.Pd.'),
  ('report_place',    'Tangerang'),
  ('grade_a_min',     '93'),
  ('grade_b_min',     '84'),
  ('grade_c_min',     '75')
ON DUPLICATE KEY UPDATE setting_value = setting_value;
