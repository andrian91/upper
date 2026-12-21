/* =====================================================================
 * Tampilan rapor siap cetak (HTML + CSS A4). Satu mapel = satu halaman.
 * Tata letak mengikuti template MASTER_SYAFANA_REPORT dari artifact:
 * nama siswa kanan-atas (miring), judul mapel, tabel NO | COMPETENCIES |
 * ACHIEVEMENT (A B C D NA) dengan centang, komentar, nama guru, footer.
 * CATATAN untuk pengembangan lanjut: ekspor Word (.docx) & PDF yang identik
 * piksel-per-piksel ada di artifact (CORE 2 & CORE 3) — lihat docs/HANDOFF.
 * ===================================================================== */
(function () {
  'use strict';
  const GR = ['A', 'B', 'C', 'D', 'NA'], GR4 = ['A', 'B', 'C', 'D'];
  const tick = on => on ? '<span class="tick">✓</span>' : '';
  const ar = s => /[\u0600-\u06FF]/.test(String(s || ''));
  const esc = window.esc;

  function groups(comps) {
    const gs = [];
    comps.forEach(c => { const g = String(c.group || '').trim(); if (!gs.length || g) gs.push({ head: g, items: [] }); gs[gs.length - 1].items.push(c); });
    return gs;
  }
  function footer(d, page) {
    const s = d.settings;
    return '<div class="rfoot"><span>Document No.: ' + esc(s.footer_doc_no || '') + '</span><span>Issued Date: ' + esc(s.footer_issued || '') + '</span><span>Revision No.: ' + esc(s.footer_revision || '') + '</span><span>Page ' + (page || '?') + ' of ' + d.total + '</span></div>';
  }
  /* lebar kolom tetap: NO | COMPETENCIES | n kolom nilai */
  const cols = (n, w, mid) => '<colgroup><col style="width:28pt"><col' + (mid ? ' style="width:' + mid + '"' : '') + '>' + ('<col style="width:' + w + '">').repeat(n) + '</colgroup>';
  function head(d) { return '<div class="rname">' + esc(d.student.name) + '</div>'; }

  function general(d, p) {
    const s = p.subject, r = p.record;
    let h = head(d) + '<div class="rtitle">' + esc(s.title) + '</div>';
    groups(p.comps).forEach(g => {
      if (g.head) h += '<div class="rgroup">' + esc(g.head) + '</div>';
      h += '<table class="rt">' + cols(5, '27pt') + '<thead><tr><th rowspan="2" class="no">NO</th><th rowspan="2">COMPETENCIES</th><th colspan="5">ACHIEVEMENT</th></tr><tr>' + GR.map(x => '<th class="g">' + x + '</th>').join('') + '</tr></thead>' +
        '<tbody><tr><td colspan="7" class="gray">' + esc(s.gray || 'Students are able to:') + '</td></tr>' +
        g.items.map((c, i) => '<tr><td class="no">' + (i + 1) + '</td><td>' + (c.subs && c.subs.length ? '<b>' + esc(c.topic) + '</b><ul>' + c.subs.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : esc(c.topic)) + '</td>' +
          GR.map(x => '<td class="g">' + tick(r.ratings[String(c.id)] === x) + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
    });
    if (s.ielts) {
      const x = r.x || {}, v = k => k === 'O' ? (x.O != null ? x.O : (x.Ocalc || '')) : (x[k] != null ? x[k] : '');
      h += '<table class="rt ielts"><colgroup><col style="width:70pt"><col><col><col><col><col></colgroup><tr><th rowspan="2">IELTS<br>Practice</th><th>Listening</th><th>Reading</th><th>Writing</th><th>Speaking</th><th>Overall</th></tr><tr>' + ['L', 'R', 'W', 'S', 'O'].map(k => '<td class="g">' + esc(v(k)) + '</td>').join('') + '</tr></table>';
    }
    h += '<div class="rcm"><div>Comment :</div><p>' + esc(r.comment) + '</p></div><div class="rsign"><span>Teacher’s Name</span><b>' + esc(s.teacher) + '</b></div>';
    return h;
  }

  function bilingual(d, p) {
    const s = p.subject, r = p.record, A = d.ARG;
    let h = head(d) + '<div class="rtitle"><div class="ar big">' + esc(s.arTitle) + '</div>' + esc(s.title) + '</div>';
    groups(p.comps).forEach(g => {
      if (g.head) h += '<div class="rgroup' + (ar(g.head) ? ' mix' : '') + '">' + esc(g.head) + '</div>';
      h += '<table class="rt">' + cols(5, '27pt') + '<thead><tr><th rowspan="2" class="no"><span class="ar">الرقم</span><br>NO</th><th rowspan="2"><span class="ar">' + (s.kind === 'islamic' ? 'الكفايات' : 'القدرات') + '</span><br>COMPETENCIES</th><th colspan="5"><span class="ar">التحصيل</span><br>ACHIEVEMENT</th></tr><tr>' +
        GR.map(x => '<th class="g"><span class="ar">' + A[x] + '</span><br>' + x + '</th>').join('') + '</tr></thead><tbody>' +
        '<tr><td colspan="7" class="gray">' + esc(s.gray || 'Students are able to :') + ' <span class="ar">' + esc(s.grayAr || 'الطلاب قادرون على') + '</span>:</td></tr>' +
        g.items.map((c, i) => '<tr><td class="no">' + (i + 1) + '</td><td>' + (c.ar ? '<div class="ar">' + esc(c.ar) + '</div>' : '') + (c.en ? '<div class="en">' + esc(c.en) + '</div>' : '') + '</td>' +
          GR.map(x => '<td class="g">' + tick(r.ratings[String(c.id)] === x) + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
    });
    return h + commentAr(r.comment, s.teacher);
  }
  function commentAr(text, teacher) {
    return '<div class="rcm"><div>Comment / <span class="ar">ملاحظة عامة</span> :</div><p' + (ar(text) ? ' class="ar"' : '') + '>' + esc(text) + '</p></div>' +
      '<div class="rsign"><span>Teacher\'s Name/ <span class="ar">اسـم المـدرّس</span></span><b>' + esc(teacher) + '</b></div>';
  }

  function tahfizh(d, p) {
    const s = p.subject, r = p.record, A = d.ARG;
    let h = head(d) + '<div class="rtitle"><div class="ar big">' + esc(s.arTitle) + '</div>' + esc(s.title) + '</div>' +
      '<table class="rt tf">' + cols(12, '22pt', '170pt') + '<thead><tr><th rowspan="2" class="no"><span class="ar">الرّقم</span><br>NO</th><th rowspan="2"><span class="ar">القدرات</span><br>COMPETENCIES</th>' +
      d.ASP.map(a => '<th colspan="4"><span class="ar">' + a[0] + '</span><br>' + a[1] + '</th>').join('') + '</tr><tr>' +
      d.ASP.map(() => GR4.map(x => '<th class="g"><span class="ar">' + A[x] + '</span><br>' + x + '</th>').join('')).join('') + '</tr></thead><tbody>' +
      '<tr><td colspan="14" class="gray">' + esc(s.gray || 'Students are able to memorize :') + ' <span class="ar">' + esc(s.grayAr || 'الطلاب قادرون على حفظ') + '</span>:</td></tr>' +
      p.comps.map((c, i) => '<tr><td class="no">' + (i + 1) + '</td><td>' + (c.ar ? '<div class="ar">' + esc(c.ar) + '</div>' : '') + (c.en ? '<div class="en">' + esc(c.en) + '</div>' : '') + '</td>' +
        [0, 1, 2].map(k => GR4.map(x => '<td class="g">' + tick(r.ratings[c.id + '#' + k] === x) + '</td>').join('')).join('') + '</tr>').join('') + '</tbody></table>';
    return h + commentAr(r.comment, r.teacher || s.teacher);
  }

  function sed(d, p) {
    const s = p.subject, r = p.record, x = r.x || {}, info = s.sed || {};
    const sup = t => esc(t || '').replace(/(\d)(st|nd|rd|th)\b/g, '$1<sup>$2</sup>');
    const box = on => '<span class="box">' + (on ? '✓' : '') + '</span>';
    let h = head(d) + '<div class="rtitle">' + esc(s.title) + '</div>' +
      '<table class="rt">' + cols(5, '31pt') + '<thead><tr><th rowspan="2" class="no">NO</th><th rowspan="2">COMPETENCIES</th><th colspan="5">ACHIEVEMENT</th></tr><tr>' + GR.map(g => '<th class="g">' + g + '</th>').join('') + '</tr></thead><tbody>' +
      '<tr><td colspan="7" class="gray">' + esc(s.gray || 'Students are able to:') + '</td></tr>' +
      p.comps.map((c, i) => '<tr><td class="no">' + (i + 1) + '</td><td>' + esc(c.topic) + '</td>' + GR.map(g => '<td class="g">' + tick(r.ratings[String(c.id)] === g) + '</td>').join('') + '</tr>').join('') + '</tbody></table>' +
      '<div class="sedbox"><div class="sh">RECOMMENDATION</div><p class="rec">' + esc(r.comment) + '</p><div class="sh">ATTENDANCE</div>' +
      '<table class="att"><tr><td>Sick</td><td>:</td><td>' + esc(x.sick == null ? '' : x.sick) + '</td><td>Days</td></tr><tr><td>Permission</td><td>:</td><td>' + esc(x.perm == null ? '' : x.perm) + '</td><td>Days</td></tr><tr><td>Absent</td><td>:</td><td>' + esc(x.abs == null ? '' : x.abs) + '</td><td>Days</td></tr></table>' +
      (info.showProm !== false ? '<div class="sh">PROMOTION</div><table class="att"><tr><td>Promoted</td><td>:</td><td>' + box(x.prom === 'yes') + '</td></tr><tr><td>Not Promoted</td><td>:</td><td>' + box(x.prom === 'no') + '</td></tr></table>' : '') +
      '<div class="sdate"><span>' + esc(info.place ? info.place + ',' : '') + '</span><span class="frac"><span>' + sup(info.hijri) + '</span><span>' + sup(info.masehi) + '</span></span></div>' +
      '<div class="ssign"><div>Parent’s Signature<br><br><br><br>______________________</div><div>Homeroom Teacher’s Signature<br><br><br><br><u>' + esc(s.teacher || s.homeroomName || '______________________') + '</u></div></div>' +
      '<div class="ssign one"><div>Principal’s Signature<br><br><br><br><u>' + esc(info.principal || d.settings.principal_name || '______________________') + '</u></div></div></div>';
    return h;
  }

  window.ReportRender = function (d) {
    if (!d.pages.length) return '<div class="empty">Belum ada mapel yang bisa ditampilkan.</div>';
    return d.pages.map(p => {
      const k = p.subject.kind;
      const body = k === 'tahfizh' ? tahfizh(d, p) : (k === 'arabic' || k === 'islamic') ? bilingual(d, p) : k === 'sed' ? sed(d, p) : general(d, p);
      return '<section class="sheet"><div class="sbody">' + body + '</div>' + footer(d, p.subject.page) + '</section>';
    }).join('');
  };
})();
