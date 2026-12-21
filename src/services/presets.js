/* Daftar kelas, susunan halaman rapor & competency awal — diambil dari artifact */
'use strict';

const CLASSES = [
  { code: '10-1', name: '10.1', level: 10, layout: 'G10' }, { code: '10-2', name: '10.2', level: 10, layout: 'G10' },
  { code: '10-3', name: '10.3', level: 10, layout: 'G10' }, { code: '10-4', name: '10.4', level: 10, layout: 'G10' },
  { code: '11A1', name: '11A1', level: 11, layout: 'G12' }, { code: '11A2', name: '11A2', level: 11, layout: 'G12' },
  { code: '11S1', name: '11S1', level: 11, layout: 'G12' }, { code: '11S2', name: '11S2', level: 11, layout: 'G12' },
  { code: '12A1', name: '12A1', level: 12, layout: 'G12' }, { code: '12A2', name: '12A2', level: 12, layout: 'G12' },
  { code: '12S1', name: '12S1', level: 12, layout: 'G12' }, { code: '12S2', name: '12S2', level: 12, layout: 'G12' }
];

const MAPEL_G10 = ['TAHFIZH', 'ARABIC', 'ISLAMIC STUDIES', 'CIVICS', 'CHEMISTRY', 'BIOLOGY', 'PHYSICS', 'HISTORY', 'BAHASA INDONESIA', 'ENGLISH', 'MATHEMATICS', 'MUSIC',
  'INFORMATION AND TECHNOLOGY', 'PHYSICAL EDUCATION', 'ECONOMICS', 'SOCIOLOGY', 'GEOGRAPHY', 'SOCIAL EMOTIONAL DEVELOPMENT'];
function mapelG12(sci, art) {
  return ['TAHFIZH', 'ARABIC', 'ISLAMIC STUDIES', 'CIVICS', sci ? 'CHEMISTRY' : 'ECONOMICS', sci ? 'BIOLOGY' : 'SOCIOLOGY', sci ? 'PHYSICS' : 'GEOGRAPHY', 'HISTORY',
    'BAHASA INDONESIA', 'ENGLISH', 'MATHEMATICS', art, 'INFORMATION AND TECHNOLOGY', 'PHYSICAL EDUCATION', 'SOCIAL EMOTIONAL DEVELOPMENT'];
}
const CLASS_MAPEL = {
  '10-1': MAPEL_G10, '10-2': MAPEL_G10, '10-3': MAPEL_G10, '10-4': MAPEL_G10,
  '11A1': mapelG12(true, 'MUSIC'), '11A2': mapelG12(true, 'MUSIC'), '11S1': mapelG12(false, 'ARTS'), '11S2': mapelG12(false, 'ARTS'),
  '12A1': mapelG12(true, 'ARTS'), '12A2': mapelG12(true, 'ARTS'), '12S1': mapelG12(false, 'ARTS'), '12S2': mapelG12(false, 'ARTS')
};
const PAGE_TOTAL = { G10: 18, G12: 15 };

function kindOfTitle(t) {
  t = String(t || '').toUpperCase();
  return /^TAHF/.test(t) ? 'tahfizh' : /^ARABIC/.test(t) ? 'arabic' : /^ISLAMIC/.test(t) ? 'islamic' : /^ENGLISH/.test(t) ? 'english' : /SOCIAL EMOTIONAL/.test(t) ? 'sed' : 'general';
}
const AR_TITLE = { tahfizh: 'التّحفيـظ', arabic: 'اللّغــة العـربيّـة', islamic: 'الدراسة الإسلامية' };

/* competency awal tiap jenis mapel (guru menimpanya) */
function presetComps(kind) {
  if (kind === 'tahfizh') return [['سورة التحريم', 'QS. ........: 1 – 12'], ['سورة الطلاق', 'QS. ........: 1 – 12'], ['سورة التغابن', 'QS. ........: 1 – 12']]
    .map(p => ({ ar: p[0], en: p[1] }));
  if (kind === 'arabic') return [
    ['التكلم والإستماع / Speaking and Listening', 'فهم المعنى الاجمالي للفقرة', 'understand the passage generally.'],
    ['', 'القاء الكلام البسيط المتعلّق بالفقرة في الدرس', 'explain simple sentence related to the passage.'],
    ['مهارة القراءة والكتابة / Reading and Writing', 'قراءة المفردات الجديدة والفقرة', 'read new vocabulary and the passage.'],
    ['', 'كتابة المفردات و الكلمات المتعلقة بالفقرة', 'write vocabulary and sentences related to the passage.'],
    ['', 'تكوين الجملة من الكلمات', 'arrange words to become a correct sentence.']
  ].map(p => ({ group: p[0], ar: p[1], en: p[2] }));
  if (kind === 'islamic') return [['فهم معنى الصبر ومبادئه الهامة والقدرة على تحديد أشكال الصبر', 'subtitle 1'], ['ممارسة الصبر في التفاعلات الاجتماعية والأنشطة التعليمية', 'subtitle 2']]
    .map(p => ({ ar: p[0], en: p[1] }));
  if (kind === 'sed') return ['treat others politely', 'have good relationships with others', 'complete the task in the given time', 'show self-confidence', 'take responsibility'].map(t => ({ topic: t }));
  if (kind === 'english') return [
    { group: 'Listening and Reading', topic: 'Demonstrate an adequate skill in answering IELTS listening questions' },
    { topic: 'Demonstrate an adequate skill in answering IELTS reading questions: Reading Passage 2' },
    { group: 'Speaking and Writing', topic: 'Demonstrate English speaking ability in answering IELTS speaking part 2 & 3: Monologue' },
    { topic: 'Create an IELTS writing Task 1: Interpreting data of a diagram' }];
  return [1, 2].map(n => ({ topic: 'Kompetensi ' + n, subs: [1, 2, 3].map(k => 'Sub-kompetensi ' + n + '.' + k) }));
}

/* contoh template komentar per jenis mapel */
function ctSample(kind) {
  if (kind === 'tahfizh') return {
    A: 'ما شاء الله، {L/P:الطالب|الطالبة} {nama} {L/P:أتمّ|أتمّت} حفظ السور المقررة بإتقان. {kalimat_kuat} {L/P:بارك الله فيه|بارك الله فيها}.',
    B: 'الحمد لله، {L/P:الطالب|الطالبة} {nama} {L/P:أحرز|أحرزت} تقدمًا جيدًا في الحفظ. {kalimat_kuat} {kalimat_lemah}',
    C: 'الحمد لله، {L/P:الطالب|الطالبة} {nama} {L/P:حفظ|حفظت} السور المقررة {L/P:ولكنه يحتاج|ولكنها تحتاج} إلى مزيد من المراجعة. {kalimat_lemah}',
    D: '{L/P:الطالب|الطالبة} {nama} لا {L/P:يزال يحتاج|تزال تحتاج} إلى مزيد من الجهد في الحفظ. {kalimat_lemah} عسى الله أن ييسّر الحفظ والمراجعة.',
    kuat: 'وقد {L/P:أجاد|أجادت} حفظ {kuat}.', lemah: '{L/P:ونرجو منه|ونرجو منها} مراجعة {lemah} باستمرار.' };
  if (kind === 'arabic' || kind === 'islamic') return {
    A: 'سبحان الله، {L/P:الطالب|الطالبة} {nama} {L/P:أظهر|أظهرت} تفوقًا ملحوظًا في {mapel}. {kalimat_kuat} {L/P:نشجّعه|نشجّعها} على مواصلة هذا الاجتهاد.',
    B: 'ما شاء الله، {L/P:أحرز|أحرزت} {nama} تقدمًا جيدًا في {mapel}. {kalimat_kuat} {kalimat_lemah}',
    C: 'الحمد لله، {L/P:يتقدم|تتقدم} {nama} بخطى ثابتة في {mapel}. {kalimat_lemah}',
    D: 'الحمد لله، لا {L/P:يزال|تزال} {nama} في طور بناء الفهم في {mapel}. {kalimat_lemah} ومع المثابرة {L/P:سيحقق|ستحقق} تقدمًا أكبر.',
    kuat: '{L/P:وقد تميّز|وقد تميّزت} بشكل خاص في {kuat}.', lemah: '{L/P:ويحتاج|وتحتاج} إلى مزيد من التدريب في {lemah}.' };
  if (kind === 'sed') return {
    A: '{nama} has shown excellent social and emotional development this semester. {kalimat_kuat} Keep it up, {nama}!',
    B: '{nama} has shown a positive attitude and good behaviour this semester. {kalimat_kuat} {kalimat_lemah}',
    C: '{nama} is developing socially and emotionally at a steady pace. {kalimat_lemah}',
    D: '{nama} still needs guidance in developing social and emotional skills. {kalimat_lemah} Consistent support at school and at home will help {nya} growth.',
    kuat: '{Dia} is able to {kuat} consistently.', lemah: '{Dia} is encouraged to keep working on the ability to {lemah}.' };
  return {
    A: 'MasyaAllah, {nama} did very well in {mapel} this semester. {kalimat_kuat} Keep up this excellent work, {nama}!\n---\nMasyaAllah, {nama} finished the semester with excellent results in {mapel}. {kalimat_kuat} Stay enthusiastic, {nama}!',
    B: 'Alhamdulillah, {nama} did well in {mapel} this semester. {kalimat_kuat} {kalimat_lemah} Keep it up, {nama}.',
    C: 'Alhamdulillah, {nama} has made steady progress in {mapel} this semester. {kalimat_lemah} Stay consistent, {nama}.',
    D: 'Alhamdulillah, {nama} has put in effort in {mapel} this semester. {kalimat_lemah} Keep trying, {nama}; every bit of practice helps.',
    kuat: '{Dia} is especially strong in {kuat}.', lemah: 'To improve further, {dia} should practise {lemah} more.' };
}

module.exports = { CLASSES, CLASS_MAPEL, PAGE_TOTAL, kindOfTitle, AR_TITLE, presetComps, ctSample };
