/* =====================================================================
 * DATA DUMMY — mengikuti isi & format "2627 SYAFANA REPORT GENERATOR".
 * Competency Tahfizh, Arabic, Islamic Studies, English, Chemistry dan
 * Social Emotional Development diambil dari preset bawaan artifact
 * (legacyPreset). Mapel lain: contoh competency tingkat SMA dengan format sama.
 * Semua nama siswa & guru FIKTIF.
 * ===================================================================== */
'use strict';

/* ---------- competency per judul mapel ---------- */
const T = (topic, subs) => ({ topic, subs: subs || [] });

const COMPS = {
  TAHFIZH: [
    ['سورة التحريم', 'QS. At Tahrim: 1 – 12'], ['سورة الطلاق', 'QS. At Thalaq: 1 – 12'],
    ['سورة التغابن', 'QS. At Taghabun: 1 – 18'], ['سورة المنافقون', 'QS. Al Munafiqun: 1 – 11'],
    ['سورة الجمعة', 'QS. Al Jumu’ah: 1 – 11']
  ].map(p => ({ ar: p[0], en: p[1] })),

  ARABIC: (() => {
    const AR = [
      ['التكلم والإستماع / Speaking and Listening', [
        ['فهم المعنى الاجمالي للفقرة', 'understand the passage generally.'],
        ['القاء الكلام البسيط المتعلّق بالفقرة في الدرس', 'explain simple sentence related to the passage.'],
        ['معرفة الأسماء الإشارة', 'recognise demonstrative words'],
        ['معرفة الأسماء الموصولة', 'recognise the conjunctions.'],
        ['معرفة فعل المضارع', 'recognise present verb.'],
        ['معرفة حرف النصب “أن”', 'recognise conjunction in the sentence.']]],
      ['مهارة القراءة والكتابة / Reading and Writing', [
        ['قراءة المفردات الجديدة والفقرة', 'read new vocabulary and the passage.'],
        ['كتابة المفردات و الكلمات المتعلقة بالفقرة', 'write vocabulary and sentences related to the passage.'],
        ['تكوين الجملة من الكلمات', 'arrange words to become a correct sentence.'],
        ['كتابة الجمل باستخدام الأفعال المضارعة والأسماء الإشارة و الأسماء الموصولة', 'write sentences using present verbs, demonstrative words, and conjunctions']]]
    ];
    const out = [];
    AR.forEach(g => g[1].forEach((p, i) => out.push({ group: i ? '' : g[0], ar: p[0], en: p[1] })));
    return out;
  })(),

  'ISLAMIC STUDIES': [
    ['فهم معنى الصبر ومبادئه الهامة والقدرة على تحديد أشكال الصبر', 'Analyze the meaning of patience, its important principles, and the ability to identify forms of patience'],
    ['ممارسة الصبر في التفاعلات الاجتماعية والأنشطة التعليمية', 'Apply and practicing patience in social interactions and educational activities'],
    ['تحليل شامل للمفاهيم الأساسية لقانون الميراث وفئات الورثة وإجراءات حساب توزيع الأصول الموروثة.', 'Comprehensively analyze the basic concepts of inheritance law, categories of heirs, and procedures for calculating the distribution of inherited assets.'],
    ['ممارسة أو حساب حالات بسيطة لتوزيع الميراث وفقًا لأحكام علم الفرائض.', 'Calculate simple cases of inheritance distribution according to the provisions of inheritance law.'],
    ['معرفة معنى تاريخ ظهور علم الكلام الإسلامي، وفهم المذاهب الرئيسية للمدارس الفكرية الكبرى.', 'Explain the meaning history of Islamic theology, and understanding the main doctrines of the major schools of thought.']
  ].map(p => ({ ar: p[0], en: p[1] })),

  ENGLISH: [
    { group: 'Listening and Reading', topic: 'Demonstrate an adequate skill in answering IELTS listening questions', subs: [] },
    { topic: 'Demonstrate an adequate skill in answering IELTS reading questions: Reading Passage 2', subs: [] },
    { group: 'Speaking and Writing', topic: 'Demonstrate English speaking ability in answering IELTS speaking part 2 & 3: Monologue', subs: [] },
    { topic: 'Create an IELTS writing Task 1: Interpreting data of a diagram', subs: [] }
  ],

  CHEMISTRY: [
    T('Fundamental Chemical Laws', ['Analyse concepts and calculations of Fundamental Chemical Laws: Lavoisier, Proust, Dalton, Avogadro, and Gay-Lussac’s laws.']),
    T('Atomic Structure', ['Write the configuration of electrons according to Bohr’s model of the atom.',
      'Analyse the periodicity trends of elements including atomic radii, ionization energy, the affinity of electrons, and electronegativity.',
      'Present information about the periodic properties of elements.'])
  ],

  'SOCIAL EMOTIONAL DEVELOPMENT': ['treat others politely', 'have good relationships with others', 'complete the task in the given time', 'show self-confidence', 'take responsibility'].map(t => T(t)),

  CIVICS: [
    T('Pancasila as the Foundation of the State', ['Analyse the values of Pancasila in the life of society, nation and state.', 'Show behaviour that reflects the values of Pancasila at school and at home.']),
    T('The 1945 Constitution', ['Explain the content and amendments of the 1945 Constitution.'])
  ],
  BIOLOGY: [
    T('Biodiversity', ['Analyse levels of biodiversity: gene, species and ecosystem.', 'Propose efforts to conserve biodiversity in Indonesia.']),
    T('Virus', ['Explain the structure, replication and role of viruses in life.'])
  ],
  PHYSICS: [
    T('Measurement', ['Use measuring instruments correctly and report results with significant figures.']),
    T('Kinematics', ['Analyse uniform and uniformly accelerated linear motion.', 'Interpret position–time and velocity–time graphs.'])
  ],
  HISTORY: [
    T('Introduction to History', ['Explain the concepts of time, space, change and continuity in history.']),
    T('Hindu–Buddhist Kingdoms in Indonesia', ['Analyse the development of Hindu–Buddhist kingdoms and their legacy in Indonesian culture.'])
  ],
  'BAHASA INDONESIA': [
    T('Teks Laporan Hasil Observasi', ['Mengidentifikasi struktur dan kebahasaan teks laporan hasil observasi.', 'Menyusun teks laporan hasil observasi secara lisan dan tulis.']),
    T('Teks Eksposisi', ['Menganalisis isi dan struktur teks eksposisi.'])
  ],
  MATHEMATICS: [
    T('Exponents and Logarithms', ['Apply the properties of exponents and logarithms to solve problems.']),
    T('Linear Equations and Inequalities', ['Solve systems of linear equations in three variables.', 'Model contextual problems using linear inequalities.'])
  ],
  MUSIC: [
    T('Elements of Music', ['Identify rhythm, melody, harmony and dynamics in a song.']),
    T('Ensemble Performance', ['Perform a simple song in a group with correct tempo and expression.'])
  ],
  ARTS: [
    T('Two-Dimensional Art', ['Create a two-dimensional artwork using elements and principles of art.']),
    T('Art Appreciation', ['Present an appreciation of a local artwork orally and in writing.'])
  ],
  'INFORMATION AND TECHNOLOGY': [
    T('Computational Thinking', ['Solve problems using decomposition, pattern recognition, abstraction and algorithms.']),
    T('Digital Literacy', ['Use productivity applications to create documents and presentations.', 'Practise safe and ethical behaviour on the internet.'])
  ],
  'PHYSICAL EDUCATION': [
    T('Big Ball Games', ['Practise basic techniques of football, volleyball and basketball.']),
    T('Physical Fitness', ['Perform exercises to improve endurance, strength and flexibility.'])
  ],
  ECONOMICS: [
    T('Basic Concepts of Economics', ['Explain scarcity, needs, wants and economic choices.']),
    T('Market and Price', ['Analyse how demand and supply form the market price.'])
  ],
  SOCIOLOGY: [
    T('Sociology as a Science', ['Explain the function of sociology in understanding social phenomena.']),
    T('Social Interaction', ['Analyse forms of social interaction and social processes in society.'])
  ],
  GEOGRAPHY: [
    T('Basic Knowledge of Geography', ['Explain the concepts, principles and approaches of geography.']),
    T('Maps and Spatial Data', ['Read and interpret maps, remote-sensing images and GIS data.'])
  ]
};

/* ---------- nama guru (fiktif) per mapel: satu guru mengajar mapel yang sama di semua kelas ---------- */
const TEACHERS = {
  TAHFIZH: ['ust.hafidz', 'Ust. Hafidz Maulana, S.Ag.'],
  ARABIC: ['ust.fauzan', 'Ust. Fauzan Hakim, Lc.'],
  'ISLAMIC STUDIES': ['ust.rahman', 'Ust. Abdul Rahman, M.Pd.I.'],
  CIVICS: ['bu.ratna', 'Ratna Wulandari, S.Pd.'],
  CHEMISTRY: ['bu.sari', 'Sari Pratiwi, S.Si.'],
  BIOLOGY: ['bu.melati', 'Melati Kusuma, S.Pd.'],
  PHYSICS: ['pak.dimas', 'Dimas Prasetyo, S.Pd.'],
  HISTORY: ['pak.yusuf', 'Yusuf Hidayat, S.Pd.'],
  'BAHASA INDONESIA': ['bu.nisa', 'Khairunnisa, S.Pd.'],
  ENGLISH: ['ms.amanda', 'Amanda Putri, S.S.'],
  MATHEMATICS: ['pak.rizal', 'Rizal Firmansyah, S.Pd.'],
  MUSIC: ['pak.galih', 'Galih Saputra, S.Sn.'],
  ARTS: ['bu.laras', 'Larasati Dewi, S.Sn.'],
  'INFORMATION AND TECHNOLOGY': ['pak.arif', 'Arif Nugroho, S.Kom.'],
  'PHYSICAL EDUCATION': ['pak.bayu', 'Bayu Aditya, S.Or.'],
  ECONOMICS: ['bu.intan', 'Intan Permata, S.E.'],
  SOCIOLOGY: ['bu.fitri', 'Fitri Handayani, S.Sos.'],
  GEOGRAPHY: ['pak.hendra', 'Hendra Gunawan, S.Pd.']
};

/* wali kelas (fiktif) */
const HOMEROOMS = {
  '10-1': ['wali.101', 'Nurul Hidayah, S.Pd.'], '10-2': ['wali.102', 'Ahmad Fadli, S.Pd.'],
  '10-3': ['wali.103', 'Siti Aminah, S.Pd.'], '10-4': ['wali.104', 'Rina Marlina, S.Pd.'],
  '11A1': ['wali.11a1', 'Fajar Ramadhan, S.Si.'], '11A2': ['wali.11a2', 'Dewi Anggraini, S.Pd.'],
  '11S1': ['wali.11s1', 'Hasan Basri, S.Pd.'], '11S2': ['wali.11s2', 'Lestari Wahyuni, S.E.'],
  '12A1': ['wali.12a1', 'Irfan Maulana, S.Pd.'], '12A2': ['wali.12a2', 'Yuliana Sari, S.Pd.'],
  '12S1': ['wali.12s1', 'Agus Setiawan, S.Pd.'], '12S2': ['wali.12s2', 'Maya Safitri, S.Sos.']
};

/* nama siswa fiktif: [nama lengkap, nickname, gender] */
const GIRLS = ['Aisyah Putri Rahmawati', 'Nadia Khairunnisa', 'Zahra Salsabila', 'Fatimah Azzahra', 'Alya Nur Fadhilah', 'Kayla Andini Putri',
  'Naura Syafira', 'Hana Maulida', 'Salma Az-Zahra', 'Raisa Amalia', 'Keisha Aulia', 'Shafa Kamila', 'Annisa Rahma', 'Talita Zahira',
  'Azkia Nabila', 'Qonita Husna', 'Laila Ramadhani', 'Syifa Maharani', 'Inaya Larasati', 'Khansa Humaira'];
const BOYS = ['Muhammad Rafi Alfarizi', 'Ahmad Fathan Hakim', 'Abdullah Zaki', 'Rayyan Al Fatih', 'Daffa Putra Pratama', 'Haikal Ramadhan',
  'Naufal Azka', 'Farel Aditya', 'Umar Abdul Aziz', 'Fadhil Akbar', 'Arkan Maulana', 'Bilal Ibrahim', 'Rizky Firmansyah', 'Yusuf Habibie',
  'Kenzie Alfarabi', 'Hafidz Al Ghifari', 'Zidan Alvaro', 'Faiz Ammar', 'Syauqi Fadlan', 'Ilham Nur Hakim'];

module.exports = { COMPS, TEACHERS, HOMEROOMS, GIRLS, BOYS };
