/* =====================================================================
 * Mesin komentar otomatis — port langsung dari artifact
 * "2627 SYAFANA REPORT GENERATOR" (CORE 1). Logika & kalimat SAMA.
 * Dipakai di server (API) dan bisa juga di-bundle ke browser.
 *
 * Bentuk data yang diharapkan (sudah dinormalisasi dari DB, lihat
 * services/reportData.js):
 *   subject = { id, kind, title, arTitle, style, comps:[{id, group, topic, subs[], ar, en}], ctpl }
 *   student = { name, nick, gender }   gender: 'he' | 'she' | ''
 *   rec     = { ratings:{ key: 'A'|'B'|'C'|'D'|'NA' }, scores:{ key: number }, comps? }
 *   key rating: "<compId>"  (Tahfizh: "<compId>#0" Tahfizh, "#1" Tajwid, "#2" Makhraj)
 * ===================================================================== */
'use strict';

const GRADES = ['A', 'B', 'C', 'D', 'NA'];
const GRADES4 = ['A', 'B', 'C', 'D'];
const SCORE = { A: 4, B: 3, C: 2, D: 1 };
const ARG = { A: 'م', B: 'جج', C: 'ج', D: 'ل', NA: 'ض' };
const BILINGUAL = { arabic: 1, islamic: 1 };
const TAHFIZH_ASP = [['تحفيظ', 'Tahfizh'], ['تجويد', 'Tajwid'], ['مخرج', 'Makhraj']];
const KINDS = {
  tahfizh: { label: 'Tahfizh (3 aspek: Tahfizh, Tajwid, Makhraj)', title: 'TAHFIZH', ar: 'التّحفيـظ', lang: 'ar' },
  arabic: { label: 'Arabic (dua bahasa, per bagian)', title: 'ARABIC', ar: 'اللّغــة العـربيّـة', lang: 'ar' },
  islamic: { label: 'Islamic Studies (dua bahasa)', title: 'ISLAMIC STUDIES', ar: 'الدراسة الإسلامية', lang: 'ar' },
  english: { label: 'English (per bagian + nilai IELTS)', title: 'ENGLISH', lang: 'en' },
  general: { label: 'Umum (Chemistry, Biology, Math, dst.)', title: '', lang: 'en' },
  sed: { label: 'Social Emotional Development', title: 'SOCIAL EMOTIONAL DEVELOPMENT', lang: 'en' }
};

function hashStr(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
function lcPhrase(s) {
  s = String(s || '').trim().replace(/[.;,:\s]+$/, '');
  if (/^[A-Z][a-z]/.test(s)) s = s.charAt(0).toLowerCase() + s.slice(1);
  return s;
}
function joinList(a) { return a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
function titleCase(s) { s = String(s || '').trim().toLowerCase(); return s.charAt(0).toUpperCase() + s.slice(1); }
function gradeFromScore(n, th) {
  th = th || { a: 93, b: 84, c: 75 };
  n = Math.round(n);
  return n >= th.a ? 'A' : n >= th.b ? 'B' : n >= th.c ? 'C' : 'D';
}
const AR_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const AR_RE_G = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;
function hasAr(s) { return AR_RE.test(String(s || '')); }
function arMajority(s) {
  s = String(s || '');
  return (s.match(AR_RE_G) || []).length > (s.match(/[A-Za-z]/g) || []).length;
}
/* pisahkan bagian Arab & Inggris (dua baris urutan bebas, atau satu baris campuran) */
function splitBi(text) {
  const t = String(text || '').trim(); let ar = '', en = '';
  const lines = t.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  if (lines.length >= 2) {
    let ai = -1; lines.forEach((l, i) => { if (ai < 0 && arMajority(l)) ai = i; });
    if (ai < 0) en = lines.join(' ');
    else { ar = lines[ai]; en = lines.filter((l, i) => i !== ai).join(' '); }
  } else if (hasAr(t)) {
    let first = -1, last = -1;
    for (let i = 0; i < t.length; i++) if (AR_RE.test(t.charAt(i))) { if (first < 0) first = i; last = i; }
    ar = t.slice(first, last + 1).trim();
    en = (t.slice(0, first) + ' ' + t.slice(last + 1)).replace(/^[\s/|\-–—:()[\]]+|[\s/|\-–—:()[\]]+$/g, '').replace(/\s{2,}/g, ' ');
  } else en = t;
  return { ar, en };
}

function compTopic(c) { return String(c.topic != null ? c.topic : c.text || '').trim().replace(/^\d+\s*[.)]\s*/, ''); }
function compSubs(c) { return (c.subs || []).map(s => String(s || '').trim()).filter(Boolean); }
function rKey(cid, k) { return k == null ? String(cid) : cid + '#' + k; }
function compsOf(subj, rec) { return subj && subj.kind === 'tahfizh' && rec && Array.isArray(rec.comps) && rec.comps.length ? rec.comps : subj.comps; }
function compRated(subj, rec, c) {
  if (!rec || !rec.ratings) return false;
  if (subj.kind === 'tahfizh') return !!(rec.ratings[rKey(c.id, 0)] || rec.ratings[rKey(c.id, 1)] || rec.ratings[rKey(c.id, 2)]);
  return !!rec.ratings[c.id];
}
function ratedCount(subj, rec) { let n = 0; compsOf(subj, rec).forEach(c => { if (compRated(subj, rec, c)) n++; }); return n; }

/* IELTS overall = rata-rata 4 skill, dibulatkan ke 0.5 terdekat (aturan IELTS) */
function ieltsOverall(x) {
  const vals = ['L', 'R', 'W', 'S'].map(k => { const s = x ? x[k] : ''; return s === '' || s == null || isNaN(Number(s)) ? null : Number(s); });
  if (vals.some(n => n == null)) return '';
  const m = vals.reduce((a, b) => a + b, 0) / 4;
  const r = Math.floor(m * 4) / 4, f = r - Math.floor(r);
  return String(f === 0.25 ? Math.floor(r) + 0.5 : f === 0.75 ? Math.floor(r) + 1 : r);
}

function pronouns(student, nick) {
  const g = student.gender;
  if (g === 'she') return { s: 'She', m: 'she', poss: 'her', obj: 'her' };
  if (g === 'he') return { s: 'He', m: 'he', poss: 'his', obj: 'him' };
  return { s: nick, m: nick, poss: nick + '’s', obj: nick };
}

/* ---------- komentar bahasa Inggris (mapel umum & English) ---------- */
function genComment(student, comps, subject, style) {
  const topic = style === 'topic';
  const full = (student.name || '').trim();
  const nick = (student.nick || '').trim() || full.split(/\s+/)[0] || 'Ananda';
  const P = pronouns(student, nick);
  const S = titleCase(subject || 'this subject');
  const rated = [];
  comps.forEach(c => {
    const r = student.ratings && student.ratings[c.id];
    if (SCORE[r]) rated.push({ text: topic ? '“' + compTopic(c).replace(/[.;,:\s]+$/, '') + '”' : lcPhrase(compSubs(c)[0] || compTopic(c)), score: SCORE[r], grade: r });
  });
  if (!rated.length) return '';
  const avg = rated.reduce((a, r) => a + r.score, 0) / rated.length;
  const level = avg >= 3.5 ? 4 : avg >= 2.75 ? 3 : avg >= 2 ? 2 : 1;
  const sp = (arr, slot) => arr[hashStr(nick + '|' + full + '|' + S + '|' + slot) % arr.length];
  const scores = rated.map(r => r.score);
  const best = Math.max(...scores), worst = Math.min(...scores), allEqual = best === worst;
  const strong = allEqual ? [] : rated.filter(r => r.score === best).slice(0, 2).map(r => r.text);
  const weak = allEqual ? [] : rated.filter(r => r.score === worst).slice(0, 2).map(r => r.text);
  const gkey = allEqual ? (rated[0].grade === 'A' ? 'A' : rated[0].grade === 'B' ? 'B' : 'CD') : '';
  const W = { 4: ['MasyaAllah', 'Alhamdulillah', 'Subhanallah'], 3: ['Alhamdulillah', 'MasyaAllah'], 2: ['Alhamdulillah'], 1: ['Alhamdulillah'] };
  const w = sp(W[level], 'w'), Np = nick + '’s';
  const op = {
    4: [w + ', ' + nick + ' did very well in ' + S + ' this semester.',
      w + ', ' + nick + ' finished the semester with excellent results in ' + S + '.',
      w + ', ' + nick + ' has done an excellent job in ' + S + ' this semester.',
      w + ', ' + Np + ' results in ' + S + ' this semester are excellent.',
      w + ', ' + nick + ' understood almost all of the ' + S + ' material very well this semester.',
      w + ', ' + nick + ' has been consistently strong in ' + S + ' this semester.'],
    3: [w + ', ' + nick + ' did well in ' + S + ' this semester.',
      w + ', ' + nick + ' has made good progress in ' + S + ' this semester.',
      w + ', ' + nick + ' understands most of the ' + S + ' material well.',
      w + ', ' + nick + ' has achieved good results in ' + S + ' this semester.',
      w + ', ' + nick + ' has been improving steadily in ' + S + ' this semester.'],
    2: [w + ', ' + nick + ' has made steady progress in ' + S + ' this semester.',
      w + ', ' + nick + ' is getting more comfortable with the ' + S + ' material.',
      w + ', ' + nick + ' has shown a good effort in ' + S + ' this semester.',
      w + ', ' + nick + ' has improved step by step in ' + S + ' this semester.',
      w + ', ' + nick + ' is making progress in ' + S + ', and the effort shows.'],
    1: [w + ', ' + nick + ' has put in effort in ' + S + ' this semester.',
      w + ', ' + nick + ' is starting to get used to the ' + S + ' material.',
      w + ', ' + nick + ' has made a start in building a foundation in ' + S + '.',
      w + ', ' + nick + ' has shown a willingness to learn in ' + S + ' this semester.']
  };
  const out = [sp(op[level], 'o')];
  const sl = joinList(strong), wl = joinList(weak);
  let maintain, improve;
  if (strong.length) {
    maintain = sp(topic ? [
      'Please maintain the good results in ' + sl + '.',
      P.s + ' is encouraged to maintain this level of understanding in ' + sl + '.',
      'It is important to keep up the understanding of ' + sl + '.',
      'The understanding of ' + sl + ' is something ' + P.m + ' should maintain.'
    ] : [
      P.s + ' should maintain the ability to ' + sl + '.',
      'Please keep up the ability to ' + sl + '.',
      P.s + ' is encouraged to keep strengthening the ability to ' + sl + '.'
    ], 's');
  } else {
    maintain = sp([
      P.s + ' is encouraged to maintain this consistent study habit and level of understanding.',
      'Please maintain the consistent effort shown in all the competencies.',
      'It is important to keep up this good learning attitude.'
    ], 's');
  }
  if (weak.length) {
    improve = sp(topic ? [
      'To improve further, ' + P.m + ' should practise ' + wl + ' more.',
      'More practice with ' + wl + ' would help ' + P.obj + ' reach an even better level.',
      'The next step is to strengthen ' + wl + ' through regular practice and exercises.',
      P.s + ' can improve by working through more questions on ' + wl + '.',
      'For better results, ' + P.m + ' should review ' + wl + ' and do more exercises.'
    ] : [
      'To improve further, ' + P.m + ' should practise how to ' + wl + '.',
      'More practice will help ' + P.obj + ' to ' + wl + ' more confidently.',
      'The next step is to do more exercises so that ' + P.m + ' can ' + wl + ' with greater confidence.'
    ], 'k');
  } else {
    const G = {
      A: ['To improve even further, ' + P.m + ' can try more challenging problems and see how the concepts apply to new situations.',
        'As a next step, ' + P.m + ' can try higher-level questions that combine several concepts.',
        'To grow further, ' + P.m + ' may explore more challenging exercises to deepen the understanding.'],
      B: ['To reach an even higher level, ' + P.m + ' should practise more varied questions and review the material regularly.',
        'The next step is to work through more varied exercises to strengthen the understanding.',
        'To improve further, ' + P.m + ' should review the material regularly and practise more exercises.'],
      CD: ['To improve, ' + P.m + ' should review the basic concepts regularly and practise more exercises.',
        'Regular practice and a review of the basics will help ' + P.obj + ' improve steadily.',
        'The next step is to go back over the basic concepts and practise them with more exercises.']
    };
    improve = sp(G[gkey], 'k');
  }
  out.push(maintain, improve);
  const nums = [];
  comps.forEach(c => { const v = student.scores && student.scores[c.id]; if (typeof v === 'number' && isFinite(v)) nums.push(v); });
  const high = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length >= 85 : level === 4;
  if (high) {
    out.push(sp([
      'Stay enthusiastic about learning, ' + nick + ', and keep this spirit going into semester two.',
      'May ' + nick + ' stay motivated and become even more enthusiastic about learning in semester two.',
      'Keep your enthusiasm for learning, ' + nick + ', and let it grow even more in semester two.',
      'Looking ahead to semester two, keep up the spirit and be even more eager to learn, ' + nick + '.',
      'I hope ' + nick + ' stays eager to learn and becomes even more motivated in the coming second semester.'
    ], 'h'));
  } else if (sp([0, 1, 2], 'z') !== 0) {
    if (level >= 3) out.push(sp(['Keep it up, ' + nick + '.', 'Keep up the good effort, ' + nick + '.', 'Well done, ' + nick + ', and keep going.', 'Keep learning and keep improving, ' + nick + '.', 'Keep this spirit up, ' + nick + '.'], 'c'));
    else if (level === 2) out.push(sp(['Keep going, ' + nick + ', you are on the right track.', 'Keep up the effort, ' + nick + '; the progress is already showing.', 'Stay consistent, ' + nick + ', and the results will follow.'], 'c'));
    else out.push(sp(['Keep trying, ' + nick + '; every bit of practice helps.', 'Stay positive, ' + nick + '; steady practice will make a difference.', 'Keep at it, ' + nick + ', and ask questions whenever you need to.'], 'c'));
  }
  return out.join(' ');
}

/* ---------- Social Emotional Development (rekomendasi wali kelas) ---------- */
function genCommentSed(student, comps) {
  const full = (student.name || '').trim();
  const nick = (student.nick || '').trim() || full.split(/\s+/)[0] || 'The student';
  const g = student.gender, P = pronouns(student, nick);
  const rated = [];
  comps.forEach(c => { const r = student.ratings && student.ratings[c.id]; if (SCORE[r]) rated.push({ text: lcPhrase(compTopic(c)), score: SCORE[r] }); });
  if (!rated.length) return '';
  const avg = rated.reduce((a, r) => a + r.score, 0) / rated.length;
  const level = avg >= 3.5 ? 4 : avg >= 2.75 ? 3 : avg >= 2 ? 2 : 1;
  const sp = (arr, slot) => arr[hashStr(nick + '|' + full + '|sed|' + slot) % arr.length];
  const scores = rated.map(r => r.score), best = Math.max(...scores), worst = Math.min(...scores);
  const strong = rated.filter(r => r.score === best && r.score >= 3).slice(0, 3).map(r => r.text);
  const weak = best === worst ? (worst <= 2 ? rated.slice(0, 2).map(r => r.text) : []) : rated.filter(r => r.score === worst).slice(0, 2).map(r => r.text);
  const op = {
    4: [nick + ' has shown excellent social and emotional development this semester.', nick + ' has shown an excellent attitude and behaviour throughout this semester.', nick + ' has shown exceptional maturity in attitude and behaviour this semester.'],
    3: [nick + ' has shown good social and emotional development this semester.', nick + ' has shown a positive attitude and good behaviour this semester.'],
    2: [nick + ' is developing socially and emotionally at a steady pace.', nick + ' has shown a fair attitude this semester, with some areas still to work on.'],
    1: [nick + ' is still developing ' + (g ? P.poss : 'the') + ' social and emotional skills.', nick + ' still needs guidance in developing social and emotional skills.']
  };
  const out = [sp(op[level], 'o')];
  if (strong.length) out.push(sp([P.s + ' is able to ' + joinList(strong) + ' consistently.', P.s + ' shows a good ability to ' + joinList(strong) + '.'], 's'));
  if (weak.length) out.push(sp([P.s + ' is encouraged to keep working on the ability to ' + joinList(weak) + '.', 'The next step for ' + P.obj + ' is to ' + joinList(weak) + ' more consistently.'], 'w'));
  if (level >= 3) out.push(sp([P.s + ' interacts well with ' + P.poss + ' peers and is a valuable member of the class community.', P.s + ' is a positive example for ' + P.poss + ' friends. Keep it up, ' + nick + '.'], 'c'));
  else out.push(sp(['With support from teachers and parents, ' + P.m + ' is expected to make further progress.', 'Consistent guidance at school and at home will help ' + P.obj + ' to grow.'], 'c'));
  return out.join(' ');
}

/* ---------- komentar bahasa Arab (Arabic, Islamic Studies) ---------- */
const AR_OPENS = { 4: 'سبحان الله.', 3: 'ما شاء الله.', 2: 'الحمد لله.', 1: 'الحمد لله.' };
const AR_SUB = { arabic: 'مادة اللغة العربية', islamic: 'مادة الدراسة الإسلامية' };
function arWho(student) {
  const fem = student.gender === 'she';
  const nm = (student.nick || '').trim() || (student.name || '').trim().split(/\s+/)[0] || '';
  return (fem ? 'الطالبة' : 'الطالب') + (nm ? ' ' + nm : '');
}
function genCommentAr(student, comps, SUB) {
  const fem = student.gender === 'she', gn = (m, f) => fem ? f : m;
  const who = arWho(student), nm = (student.name || '').trim();
  const rated = [];
  comps.forEach(c => {
    const r = student.ratings && student.ratings[c.id];
    if (SCORE[r]) rated.push({ text: '«' + String(c.ar || c.en || '').trim().replace(/[.;,:،\s]+$/, '') + '»', score: SCORE[r], grade: r });
  });
  if (!rated.length) return '';
  const avg = rated.reduce((a, r) => a + r.score, 0) / rated.length;
  const level = avg >= 3.5 ? 4 : avg >= 2.75 ? 3 : avg >= 2 ? 2 : 1;
  const seed = hashStr(nm + '|ar|' + SUB), pick = (arr, sh) => arr[(seed + (sh || 0)) % arr.length];
  let strong = rated.filter(r => r.grade === 'A');
  if (!strong.length && level >= 3) strong = rated.filter(r => r.grade === 'B');
  let weak = rated.filter(r => r.grade === 'D').concat(rated.filter(r => r.grade === 'C'));
  strong = strong.slice(0, 2).map(r => r.text);
  weak = weak.slice(0, 2).map(r => r.text);
  if (weak.length && strong.length && rated.every(r => r.grade === rated[0].grade)) strong = [];
  const jl = a => a.join(' و');
  const op = {
    4: [who + ' ' + gn('أظهر', 'أظهرت') + ' تفوقًا ملحوظًا في ' + SUB + ' خلال هذا الفصل الدراسي، ' + gn('ولديه', 'ولديها') + ' فهم قوي جدًا للمادة.',
      who + ' ' + gn('حقق', 'حققت') + ' نتائج ممتازة في ' + SUB + ' هذا الفصل، ' + gn('ويتمتع', 'وتتمتع') + ' بفهم عميق للمادة.'],
    3: [who + ' ' + gn('أحرز', 'أحرزت') + ' تقدمًا جيدًا في ' + SUB + ' هذا الفصل الدراسي، ' + gn('ويفهم', 'وتفهم') + ' معظم المادة جيدًا.',
      who + ' ' + gn('حقق', 'حققت') + ' نتائج جيدة في ' + SUB + ' هذا الفصل، ' + gn('ويُظهر', 'وتُظهر') + ' فهمًا متينًا للمادة.'],
    2: [who + ' ' + gn('أحرز', 'أحرزت') + ' تقدمًا مقبولًا في ' + SUB + ' هذا الفصل الدراسي، ولكن لا تزال بعض الجوانب بحاجة إلى مزيد من الاهتمام.',
      who + ' ' + gn('يتقدم', 'تتقدم') + ' بخطى ثابتة في ' + SUB + '، ' + gn('لكنه لم يُتقن', 'لكنها لم تُتقن') + ' بعض أجزاء المادة بعد.'],
    1: [who + ' لا ' + gn('يزال', 'تزال') + ' في طور بناء ' + gn('فهمه', 'فهمها') + ' ل' + SUB + ' ولم ' + gn('يصل', 'تصل') + ' بعد إلى المستوى المطلوب.',
      who + ' ' + gn('وجد', 'وجدت') + ' ' + SUB + ' صعبة هذا الفصل، ' + gn('ويحتاج', 'وتحتاج') + ' إلى مزيد من الدعم للوصول إلى المستوى المطلوب.']
  };
  const out = [AR_OPENS[level], pick(op[level])];
  if (strong.length) out.push(pick([gn('وقد تميّز', 'وقد تميّزت') + ' بشكل خاص في ' + jl(strong) + '.', gn('ويُبدي', 'وتُبدي') + ' قوة خاصة في ' + jl(strong) + '.'], 1));
  if (weak.length) out.push(pick(['وللتحسّن أكثر، ' + gn('يحتاج', 'تحتاج') + ' إلى مزيد من التدريب والتوجيه في ' + jl(weak) + '.', gn('ويُشجَّع', 'وتُشجَّع') + ' على مراجعة المادة وطلب المساعدة في ' + jl(weak) + '.'], 2));
  if (level >= 3) out.push(gn('نشجّعه', 'نشجّعها') + ' على مواصلة هذا الاجتهاد وبذل المزيد من الجهد لتحقيق نتائج أفضل، ' + gn('بارك الله فيه', 'بارك الله فيها') + '.');
  else if (level === 2) out.push('ومع المثابرة والاجتهاد، من المتوقع أن ' + gn('يحقق', 'تحقق') + ' مزيدًا من التقدم.');
  else out.push('إن التدريب المنتظم والدعم في المدرسة والمنزل ' + gn('سيساعدانه', 'سيساعدانها') + ' على التقدم.');
  return out.join(' ');
}

/* ---------- komentar Tahfizh (bahasa Arab) ---------- */
function genCommentTahfizh(student, comps) {
  const fem = student.gender === 'she', gn = (m, f) => fem ? f : m;
  const who = arWho(student), asp = [[], [], []], all = [];
  comps.forEach(c => {
    for (let k = 0; k < 3; k++) {
      const r = student.ratings && student.ratings[rKey(c.id, k)];
      if (SCORE[r]) { asp[k].push({ c, s: SCORE[r] }); all.push(SCORE[r]); }
    }
  });
  if (!all.length) return '';
  const avg = a => a.length ? a.reduce((x, y) => x + (y.s != null ? y.s : y), 0) / a.length : null;
  const A = avg(all), level = A >= 3.5 ? 4 : A >= 2.75 ? 3 : A >= 2 ? 2 : 1;
  const nameOf = c => {
    const t = String(c.ar || '').trim();
    if (t) return t.replace(/^سورة\s+/, '');
    return String(c.en || '').trim().replace(/^QS\.?\s*/i, '').replace(/\s*:.*$/, '');
  };
  const list = a => {
    const n = a.map(x => nameOf(x.c)).filter(Boolean);
    if (!n.length) return '';
    return (n.length === 1 ? 'سورة ' : 'سور ') + n.join(' و');
  };
  const out = [AR_OPENS[level]];
  const src = asp[0].length ? asp[0] : asp[1].length ? asp[1] : asp[2];
  const t = avg(asp[0].length ? asp[0] : src), L = list(src);
  if (t >= 3.5) out.push(who + ' ' + gn('أتمّ', 'أتمّت') + ' حفظ ' + L + ' بإتقان.');
  else if (t >= 2.75) out.push(who + ' ' + gn('أحرز', 'أحرزت') + ' تقدمًا ملحوظًا في حفظ ' + L + '.');
  else if (t >= 2) out.push(who + ' ' + gn('حفظ', 'حفظت') + ' ' + L + '، ' + gn('ولكنه يحتاج', 'ولكنها تحتاج') + ' إلى مزيد من المراجعة.');
  else out.push(who + ' لا ' + gn('يزال يحتاج', 'تزال تحتاج') + ' إلى مزيد من الجهد في حفظ ' + L + '.');
  const tj = avg(asp[1]), mk = avg(asp[2]), p = gn('ه', 'ها');
  if (tj != null || mk != null) {
    const okT = tj == null || tj >= 2.75, okM = mk == null || mk >= 2.75;
    if (okT && okM) {
      const ex = Math.min(tj == null ? 4 : tj, mk == null ? 4 : mk) >= 3.5;
      if (tj != null && mk != null) out.push('وتلاوت' + p + ' للقرآن ونطق' + p + ' للحروف ' + (ex ? 'ممتازان' : 'جيدان') + '.');
      else if (tj != null) out.push('وتلاوت' + p + ' للقرآن ' + (ex ? 'ممتازة' : 'جيدة') + '.');
      else out.push('ونطق' + p + ' للحروف ' + (ex ? 'ممتاز' : 'جيد') + '.');
    } else {
      const need = [];
      if (!okT) need.push('أحكام التجويد');
      if (!okM) need.push('مخارج الحروف');
      out.push('و' + gn('يحتاج', 'تحتاج') + ' إلى مزيد من التدريب على ' + need.join(' و') + '.');
    }
  }
  const weak = asp[0].filter(x => x.s <= 2);
  if (weak.length && weak.length < asp[0].length) out.push(gn('ونرجو منه', 'ونرجو منها') + ' مراجعة ' + list(weak) + ' باستمرار.');
  out.push(level >= 3 ? gn('بارك الله فيه', 'بارك الله فيها') + '.' : 'عسى الله أن ' + gn('ييسّر له', 'ييسّر لها') + ' الحفظ والمراجعة.');
  return out.join(' ');
}

/* ---------- template komentar milik guru ---------- */
const CT_TAGS = ['{nama}', '{nama_lengkap}', '{mapel}', '{Dia}', '{dia}', '{nya}', '{kuat}', '{lemah}', '{nilai}', '{predikat}', '{kalimat_kuat}', '{kalimat_lemah}', '{L/P:laki|perempuan}'];
function ctOn(subj) { const t = subj.ctpl; return !!(t && t.on && ['A', 'B', 'C', 'D'].some(k => String(t[k] || '').trim())); }
function ctFill(text, ctx) {
  return String(text || '')
    .replace(/\{\s*L\s*\/\s*P\s*:([^|}]*)\|([^}]*)\}/gi, (m, a, b) => ctx.fem ? b : a)
    .replace(/\{\s*([A-Za-z_]+)\s*\}/g, (m, k) => Object.prototype.hasOwnProperty.call(ctx.v, k) ? ctx.v[k] : m);
}
function ctTidy(t) {
  return String(t).replace(/[ \t]+/g, ' ').replace(/ +([.,;:!?،؛])/g, '$1').replace(/([.!?])\s*\.(?!\.)/g, '$1').replace(/\s*\n\s*/g, ' ').trim();
}
function tplComment(subj, st, rec) {
  const t = subj.ctpl, list = [];
  compsOf(subj, rec).forEach(c => {
    const ks = subj.kind === 'tahfizh' ? [0, 1, 2] : [null], pts = [], nums = [];
    ks.forEach(k => { const key = rKey(c.id, k), g = rec.ratings && rec.ratings[key], v = rec.scores && rec.scores[key]; if (SCORE[g]) pts.push(SCORE[g]); if (typeof v === 'number' && isFinite(v)) nums.push(v); });
    if (pts.length) list.push({ c, p: pts.reduce((a, b) => a + b, 0) / pts.length, nums });
  });
  if (!list.length) return '';
  const avg = list.reduce((a, x) => a + x.p, 0) / list.length;
  const lvl = avg >= 3.5 ? 'A' : avg >= 2.75 ? 'B' : avg >= 2 ? 'C' : 'D';
  let main = String(t[lvl] || '').trim();
  if (!main) return '';
  const variants = main.split(/\n\s*-{3,}\s*\n/).map(x => x.trim()).filter(Boolean);
  const full = (st.name || '').trim(), nick = (st.nick || '').trim() || full.split(/\s+/)[0] || 'Ananda';
  main = variants[hashStr(full + '|' + subj.id + '|' + lvl) % variants.length];
  const useAr = arMajority(main);
  const nm = c => {
    if (subj.kind === 'tahfizh') return useAr ? String(c.ar || c.en || '').trim() : String(c.en || c.ar || '').trim();
    if (BILINGUAL[subj.kind]) return String(useAr ? (c.ar || c.en) : (c.en || c.ar) || '').trim().replace(/[.;,:،\s]+$/, '');
    if (subj.kind === 'sed') return lcPhrase(compTopic(c));
    return compTopic(c).replace(/[.;,:\s]+$/, '');
  };
  const jl = a => useAr ? a.join(' و') : joinList(a);
  const ps = list.map(x => x.p), best = Math.max(...ps), worst = Math.min(...ps);
  let strong = best === worst ? [] : list.filter(x => x.p === best && x.p >= 3);
  let weak = best === worst ? (worst <= 2 ? list : []) : list.filter(x => x.p === worst && x.p < 3.5);
  strong = strong.slice(0, 2).map(x => nm(x.c)).filter(Boolean);
  weak = weak.slice(0, 2).map(x => nm(x.c)).filter(Boolean);
  const fem = st.gender === 'she', he = st.gender === 'he';
  let allNums = []; list.forEach(x => { allNums = allNums.concat(x.nums); });
  const v = {
    nama: nick, nama_lengkap: full, mapel: useAr && subj.arTitle ? subj.arTitle : titleCase(subj.title || ''),
    Dia: fem ? 'She' : he ? 'He' : nick, dia: fem ? 'she' : he ? 'he' : nick, nya: fem ? 'her' : he ? 'his' : nick + '’s',
    kuat: jl(strong), lemah: jl(weak), predikat: lvl,
    nilai: allNums.length ? String(Math.round(allNums.reduce((a, b) => a + b, 0) / allNums.length * 10) / 10) : ''
  };
  const ctx = { fem, v };
  v.kalimat_kuat = strong.length ? ctFill(t.kuat || '', ctx) : '';
  v.kalimat_lemah = weak.length ? ctFill(t.lemah || '', ctx) : '';
  return ctTidy(ctFill(main, ctx));
}

function autoComment(subj, st, rec) {
  rec = rec || {};
  if (ctOn(subj)) { const tc = tplComment(subj, st, rec); if (tc) return tc; }
  const s = { name: st.name, nick: st.nick, gender: st.gender, ratings: rec.ratings || {}, scores: rec.scores || {} };
  if (subj.kind === 'tahfizh') return genCommentTahfizh(s, compsOf(subj, rec));
  if (BILINGUAL[subj.kind]) return genCommentAr(s, subj.comps, AR_SUB[subj.kind]);
  if (subj.kind === 'sed') return genCommentSed(s, subj.comps);
  return genComment(s, subj.comps, subj.title, subj.style);
}
/* komentar yang tercetak di rapor */
function commentOf(subj, st, rec) {
  if (!rec) return '';
  return rec.auto === false ? (rec.comment || '') : autoComment(subj, st, rec);
}

/* nilai rata-rata (poin A=4..D=1) & predikat satu mapel — dipakai leger */
function subjectSummary(subj, rec) {
  if (!rec) return null;
  const pts = [], nums = [];
  compsOf(subj, rec).forEach(c => {
    const ks = subj.kind === 'tahfizh' ? [0, 1, 2] : [null];
    ks.forEach(k => {
      const key = rKey(c.id, k), g = rec.ratings && rec.ratings[key], v = rec.scores && rec.scores[key];
      if (SCORE[g]) pts.push(SCORE[g]);
      if (typeof v === 'number' && isFinite(v)) nums.push(v);
    });
  });
  if (!pts.length && !nums.length) return null;
  const avgPts = pts.length ? pts.reduce((a, b) => a + b, 0) / pts.length : null;
  /* nilai angka dipakai hanya bila semua competency yang dinilai punya angka */
  const avgScore = nums.length && nums.length >= pts.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null;
  const grade = avgScore != null ? gradeFromScore(avgScore) : avgPts >= 3.5 ? 'A' : avgPts >= 2.75 ? 'B' : avgPts >= 2 ? 'C' : 'D';
  return { avgPts, avgScore, grade };
}

module.exports = {
  GRADES, GRADES4, SCORE, ARG, BILINGUAL, KINDS, TAHFIZH_ASP, CT_TAGS,
  hashStr, lcPhrase, joinList, titleCase, gradeFromScore, hasAr, arMajority, splitBi,
  compTopic, compSubs, rKey, compsOf, compRated, ratedCount, ieltsOverall,
  genComment, genCommentSed, genCommentAr, genCommentTahfizh, ctOn, tplComment, autoComment, commentOf, subjectSummary
};
