/* =====================================================================
 * Syafana Rapor — aplikasi satu halaman (SPA), tanpa framework.
 * Rute (hash):
 *   #/login                 masuk
 *   #/                      beranda (mapel saya / kelas saya)
 *   #/class/:id/:tab        kelas: mapel | siswa | rapor
 *   #/subject/:id/:tab      mapel: nilai | pengaturan | competency | template | excel
 *   #/grade/:sid/:stuId     layar penilaian satu siswa
 *   #/report/:cid/:stuId    rapor lengkap siap cetak
 *   #/admin/:tab            admin: users | kelas | tahun | pengaturan
 *   #/akun                  akun saya
 * ===================================================================== */
(function () {
  'use strict';
  const $app = document.getElementById('app');
  const S = { user: null, subj: null };           // S.subj = cache data mapel yang sedang dibuka
  const GR = ['A', 'B', 'C', 'D', 'NA'], GR4 = ['A', 'B', 'C', 'D'];
  const ASP = ['Tahfizh', 'Tajwid', 'Makhraj'];
  const ROLE = { admin: 'Admin', wali: 'Wali kelas', guru: 'Guru' };

  /* ---------- kerangka layar ---------- */
  function shell(title, sub, body, opt) {
    opt = opt || {};
    const r = location.hash;
    const nav = [['#/', '🏠', 'Beranda'], ['#/akun', '👤', 'Akun']];
    if (S.user && S.user.role === 'admin') nav.splice(1, 0, ['#/admin/users', '⚙️', 'Admin']);
    $app.innerHTML =
      '<header class="top">' + (opt.back ? '<button class="back" data-act="back" aria-label="Kembali">‹</button>' : '') +
      '<h1>' + esc(title) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</h1>' + (opt.right || '') + '</header>' +
      '<main id="main">' + body + '</main>' +
      '<nav class="nav">' + nav.map(n => '<a href="' + n[0] + '" class="' + ((n[0] === '#/' ? (r === '#/' || r === '') : r.indexOf(n[0].split('/').slice(0, 2).join('/')) === 0) ? 'on' : '') + '"><b>' + n[1] + '</b>' + n[2] + '</a>').join('') + '</nav>';
  }
  function tabs(base, list, cur) { return '<div class="tabs">' + list.map(t => '<a href="' + base + t[0] + '" class="' + (t[0] === cur ? 'on' : '') + '">' + t[1] + '</a>').join('') + '</div>'; }
  function loading() { shell('Memuat…', '', '<div class="empty"><span class="spin"></span></div>'); }
  function errorView(e) { shell('Terjadi kesalahan', '', '<div class="card"><p>' + esc(e.message) + '</p><a class="btn" href="#/">Kembali ke beranda</a></div>', { back: true }); }
  const main = () => document.getElementById('main');

  /* dialog sederhana: dialog(html, onSubmit(form)) */
  function dialog(html, onOk, okText) {
    const d = document.createElement('dialog');
    d.innerHTML = '<form method="dialog">' + html + '<div class="btns" style="justify-content:flex-end;margin-top:14px"><button class="btn" value="cancel" formnovalidate>Batal</button><button class="btn primary" value="ok">' + (okText || 'Simpan') + '</button></div></form>';
    document.body.appendChild(d);
    d.addEventListener('close', async () => {
      if (d.returnValue === 'ok' && onOk) { try { await onOk(d.querySelector('form')); } catch (e) { toast(e.message, true); } }
      d.remove();
    });
    d.showModal();
    return d;
  }
  function confirmBox(text, onYes, okText) { dialog('<p style="white-space:pre-wrap">' + esc(text) + '</p>', onYes, okText || 'Ya, lanjutkan'); }
  function pickFile(accept, cb) {
    const i = document.createElement('input'); i.type = 'file'; i.accept = accept;
    i.onchange = () => { if (i.files[0]) cb(i.files[0]); }; i.click();
  }
  function download(url) { const a = document.createElement('a'); a.href = url; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); }

  /* ===================== LOGIN ===================== */
  function viewLogin() {
    $app.innerHTML = '<div class="login"><form class="card" id="lf"><h1>Syafana Rapor</h1><div class="hint">Masuk dengan akun dari admin sekolah</div>' +
      '<label class="f">Username</label><input name="username" autocomplete="username" required autocapitalize="none">' +
      '<label class="f">Password</label><input name="password" type="password" autocomplete="current-password" required>' +
      '<button class="btn primary block" style="margin-top:16px">Masuk</button><div class="save-st err" id="lerr" style="margin-top:8px"></div></form></div>';
    document.getElementById('lf').onsubmit = async e => {
      e.preventDefault();
      const f = e.target;
      try {
        const r = await API.post('/api/auth/login', { username: f.username.value, password: f.password.value });
        S.user = r.user; location.hash = '#/';
      } catch (er) { document.getElementById('lerr').textContent = er.message; }
    };
  }

  /* ===================== BERANDA ===================== */
  async function viewHome() {
    const [cl, mine] = await Promise.all([API.get('/api/classes'), API.get('/api/classes/my-subjects')]);
    let h = '';
    if (!cl.year) h += '<div class="card">Belum ada tahun ajaran aktif. ' + (S.user.role === 'admin' ? '<a href="#/admin/tahun">Buat di menu Admin</a>.' : 'Hubungi admin.') + '</div>';
    if (mine.length) {
      h += '<div class="card"><h2>Mapel yang saya ampu</h2><div class="list">' + mine.map(s => {
        const pct = s.students ? Math.round(s.rated / s.students * 100) : 0;
        return '<a class="item" href="#/subject/' + s.id + '/nilai"><div class="main"><div class="t">' + esc(s.title) + '</div><div class="s">Kelas ' + esc(s.class_name) + ' · Hal. ' + (s.page_no || '?') + ' · ' + s.rated + '/' + s.students + ' siswa dinilai</div><div class="prog"><i style="width:' + pct + '%"></i></div></div><span class="chev">›</span></a>';
      }).join('') + '</div></div>';
    }
    if (cl.classes.length) {
      h += '<div class="card"><h2>' + (S.user.role === 'guru' ? 'Kelas tempat saya mengajar' : 'Kelas') + '</h2><div class="list">' + cl.classes.map(c =>
        '<a class="item" href="#/class/' + c.id + '/mapel"><div class="main"><div class="t">Kelas ' + esc(c.name) + (c.isHomeroom ? ' <span class="badge ok">Wali</span>' : '') + '</div><div class="s">' + c.students + ' siswa · Wali: ' + esc(c.homeroom_name || c.homeroom_user || '—') + '</div></div><span class="chev">›</span></a>').join('') + '</div></div>';
    }
    if (!mine.length && !cl.classes.length && cl.year) h += '<div class="empty">Anda belum ditugaskan ke kelas atau mapel mana pun.<br>Minta admin / wali kelas menetapkan Anda sebagai guru pengampu.</div>';
    shell('Halo, ' + S.user.full_name, cl.year ? 'Tahun ajaran ' + cl.year.name + ' · Semester ' + cl.year.semester : '', h);
  }

  /* ===================== KELAS ===================== */
  async function viewClass(id, tab) {
    tab = tab || 'mapel';
    const d = await API.get('/api/classes/' + id);
    const c = d.cls;
    let h = tabs('#/class/' + id + '/', [['mapel', 'Mapel'], ['siswa', 'Siswa (' + d.students.length + ')'], ['rapor', 'Rapor & leger']], tab);
    if (tab === 'mapel') {
      h += '<div class="list">' + d.subjects.map(s => {
        const pct = d.students.length ? Math.round(s.rated / d.students.length * 100) : 0;
        return '<a class="item" href="#/subject/' + s.id + '/nilai"><span class="badge">' + (s.page_no || '?') + '</span><div class="main"><div class="t">' + esc(s.title) + '</div><div class="s">' + esc(s.teacher_name || s.teacher_user || 'Guru belum ditetapkan') + ' · ' + s.rated + '/' + d.students.length + (s.canEdit ? '' : ' · hanya lihat') + '</div><div class="prog"><i style="width:' + pct + '%"></i></div></div><span class="chev">›</span></a>';
      }).join('') + '</div>';
      if (d.manage) h += '<button class="btn block" style="margin-top:12px" data-act="addSubj">+ Tambah mapel</button>';
    } else if (tab === 'siswa') {
      if (d.manage) h += '<div class="btns" style="margin-bottom:10px"><button class="btn primary" data-act="addStu">+ Siswa</button><button class="btn" data-act="bulkStu">Tempel banyak</button><button class="btn green" data-act="impStu">⬆ Impor Excel</button><a class="btn" href="/api/classes/' + id + '/students/template.xlsx">⬇ Template</a></div>';
      h += d.students.length ? '<div class="list">' + d.students.map((s, i) =>
        '<div class="item" data-act="' + (d.manage ? 'editStu' : '') + '" data-id="' + s.id + '"><span class="badge">' + (i + 1) + '</span><div class="main"><div class="t">' + esc(s.name) + '</div><div class="s">NIS ' + esc(s.nis || '— belum diisi') + ' · ' + esc(s.nick || '-') + ' · ' + (s.gender === 'she' ? 'P' : s.gender === 'he' ? 'L' : '?') + '</div></div>' + (d.manage ? '<span class="chev">✎</span>' : '') + '</div>').join('') + '</div>'
        : '<div class="empty">Belum ada siswa. ' + (d.manage ? 'Tambahkan atau impor dari Excel.' : '') + '</div>';
    } else {
      h += '<div class="card"><h2>Rapor lengkap per siswa</h2><div class="list">' + d.students.map(s =>
        '<a class="item" href="#/report/' + id + '/' + s.id + '"><div class="main"><div class="t">' + esc(s.name) + '</div><div class="s">NIS ' + esc(s.nis || '-') + '</div></div><span class="chev">›</span></a>').join('') + '</div></div>';
      if (d.manage) h += '<div class="card"><h2>Wali kelas</h2><div class="btns"><a class="btn orange" href="/api/reports/class/' + id + '/leger.xlsx">⬇ Leger kelas (Excel)</a><a class="btn" href="/api/reports/class/' + id + '/backup.json">⬇ Cadangan .json</a><button class="btn green" data-act="impJson">⬆ Impor .json aplikasi lama</button></div>' +
        '<p class="hint">Impor .json: pilih file dari tombol “Simpan data (.json)” di aplikasi lama. Siswa dicocokkan lewat NIS, mapel lewat nomor halaman. Competency mapel di kelas ini akan diganti isi file.</p></div>';
    }
    shell('Kelas ' + c.name, (c.layout === 'G10' ? 'Rapor 18 halaman' : 'Rapor 15 halaman') + ' · Wali: ' + (c.homeroom_name || '—'), h, { back: true });
    bindClass(id, d);
  }
  function stuForm(s) {
    s = s || {};
    return '<h3 style="margin-top:0">' + (s.id ? 'Ubah siswa' : 'Tambah siswa') + '</h3>' +
      '<label class="f">NIS</label><input name="nis" inputmode="numeric" value="' + esc(s.nis || '') + '">' +
      '<label class="f">Nama lengkap</label><input name="name" required value="' + esc(s.name || '') + '">' +
      '<label class="f">Nickname (dipakai di komentar)</label><input name="nick" value="' + esc(s.nick || '') + '">' +
      '<label class="f">Jenis kelamin</label><select name="gender"><option value="">—</option><option value="he"' + (s.gender === 'he' ? ' selected' : '') + '>L (siswa)</option><option value="she"' + (s.gender === 'she' ? ' selected' : '') + '>P (siswi)</option></select>';
  }
  function bindClass(id, d) {
    main().onclick = e => {
      const t = e.target.closest('[data-act]'); if (!t) return;
      const a = t.getAttribute('data-act');
      if (a === 'addStu') dialog(stuForm(), async f => { await API.post('/api/classes/' + id + '/students', { nis: f.nis.value, name: f.name.value, nick: f.nick.value, gender: f.gender.value }); toast('Siswa ditambahkan'); route(); });
      if (a === 'editStu') {
        const s = d.students.find(x => x.id === Number(t.getAttribute('data-id')));
        const dl = dialog(stuForm(s) + '<button type="button" class="btn danger sm" style="margin-top:10px" id="delStu">Keluarkan dari kelas</button>', async f => {
          await API.put('/api/classes/' + id + '/students/' + s.id, { nis: f.nis.value, name: f.name.value, nick: f.nick.value, gender: f.gender.value }); toast('Tersimpan'); route();
        });
        dl.querySelector('#delStu').onclick = () => { dl.close(); confirmBox('Keluarkan ' + s.name + ' dari kelas ini? Nilai yang sudah ada tetap tersimpan.', async () => { await API.del('/api/classes/' + id + '/students/' + s.id); route(); }, 'Keluarkan'); };
      }
      if (a === 'bulkStu') dialog('<h3 style="margin-top:0">Tempel banyak siswa</h3><p class="hint">Satu siswa per baris: NIS | Nama lengkap | Nickname | L/P</p><textarea name="t" rows="10"></textarea>', async f => {
        const list = f.t.value.split(/\n/).map(l => l.split(/\||\t/).map(x => x.trim())).filter(p => p.join('')).map(p => p.length === 1 ? { name: p[0] } : { nis: p[0], name: p[1], nick: p[2], gender: p[3] });
        const r = await API.post('/api/classes/' + id + '/students', list); toast(r.ids.length + ' siswa disimpan'); route();
      }, 'Tambahkan');
      if (a === 'impStu') pickFile('.xlsx', async file => { try { const r = await API.upload('/api/classes/' + id + '/students/import', file); toast(r.imported + ' siswa diimpor'); route(); } catch (er) { toast(er.message, true); } });
      if (a === 'impJson') pickFile('.json,application/json', async file => { try { toast('Mengimpor…'); const r = await API.upload('/api/reports/class/' + id + '/import-json', file); toast(r.students + ' siswa, ' + r.subjects.length + ' mapel diimpor'); route(); } catch (er) { toast(er.message, true); } });
      if (a === 'addSubj') dialog('<h3 style="margin-top:0">Tambah mapel</h3><label class="f">Judul</label><input name="title" required placeholder="mis. CHEMISTRY"><label class="f">Jenis</label><select name="kind">' +
        ['general', 'english', 'tahfizh', 'arabic', 'islamic', 'sed'].map(k => '<option value="' + k + '">' + k + '</option>').join('') + '</select><label class="f">Halaman rapor</label><input name="page" type="number" min="1" max="18">',
        async f => { const r = await API.post('/api/classes/' + id + '/subjects', { title: f.title.value, kind: f.kind.value, page_no: f.page.value || null }); location.hash = '#/subject/' + r.id + '/pengaturan'; });
    };
  }

  /* ===================== MAPEL ===================== */
  async function loadSubj(id, force) {
    if (!force && S.subj && S.subj.subject.id === Number(id)) return S.subj;
    S.subj = await API.get('/api/subjects/' + id);
    return S.subj;
  }
  async function viewSubject(id, tab) {
    tab = tab || 'nilai';
    const d = await loadSubj(id, true), s = d.subject;
    const T = [['nilai', 'Nilai siswa']];
    if (d.edit) T.push(['pengaturan', 'Pengaturan'], ['competency', 'Competency'], ['template', 'Template komentar'], ['excel', 'Excel']);
    let h = tabs('#/subject/' + id + '/', T, tab);
    if (tab === 'nilai') h += subjNilai(d);
    else if (tab === 'pengaturan') h += await subjSettings(d);
    else if (tab === 'competency') h += subjComps(d);
    else if (tab === 'template') h += subjTemplate(d);
    else if (tab === 'excel') h += subjExcel(d);
    shell(s.title, 'Kelas ' + s.className + ' · Hal. ' + (s.page || '?') + (d.edit ? '' : ' · hanya lihat'), h, { back: true });
    bindSubject(id, tab, d);
  }
  function subjNilai(d) {
    if (!d.students.length) return '<div class="empty">Kelas ini belum punya siswa. Wali kelas perlu mengisi daftar siswa dulu.</div>';
    return '<div class="list">' + d.students.map(st => {
      const p = st.progress, pct = p.total ? Math.round(p.rated / p.total * 100) : 0;
      return '<a class="item" href="#/grade/' + d.subject.id + '/' + st.id + '"><div class="main"><div class="t">' + esc(st.name) + '</div><div class="s">' + esc(st.nis || '-') + ' · ' + p.rated + '/' + p.total + ' competency' + (p.auto ? '' : ' · komentar manual') + '</div><div class="prog"><i style="width:' + pct + '%"></i></div></div>' +
        (p.rated === p.total && p.total ? '<span class="badge ok">✓</span>' : '') + '<span class="chev">›</span></a>';
    }).join('') + '</div>';
  }
  async function subjSettings(d) {
    const s = d.subject, bi = s.kind === 'tahfizh' || s.kind === 'arabic' || s.kind === 'islamic';
    let teachers = [];
    if (S.user.role !== 'guru') { try { teachers = await API.get('/api/teachers'); } catch (e) { /* abaikan */ } }
    let h = '<form class="card" id="sf"><h2>Pengaturan mapel</h2>' +
      '<label class="f">Judul mapel (di rapor)</label><input name="title" value="' + esc(s.title) + '">' +
      (bi ? '<label class="f">Judul bahasa Arab</label><input name="arTitle" class="ar" value="' + esc(s.arTitle) + '">' : '') +
      '<div class="two"><div><label class="f">Halaman rapor</label><input name="page" type="number" min="1" max="18" value="' + (s.page || '') + '"></div>' +
      '<div><label class="f">Jenis</label><select name="kind">' + Object.keys(d.kinds).map(k => '<option value="' + k + '"' + (k === s.kind ? ' selected' : '') + '>' + esc(d.kinds[k].label) + '</option>').join('') + '</select></div></div>' +
      '<label class="f">' + (s.kind === 'sed' ? 'Nama wali kelas (tercetak)' : 'Teacher’s name (tercetak)') + '</label><input name="teacher" value="' + esc(s.teacher) + '">' +
      (teachers.length ? '<label class="f">Akun guru pengampu (yang boleh mengisi nilai)</label><select name="teacherUserId"><option value="">— belum ditetapkan —</option>' + teachers.map(t => '<option value="' + t.id + '"' + (t.id === s.teacherUserId ? ' selected' : '') + '>' + esc(t.full_name) + ' (' + ROLE[t.role] + ')</option>').join('') + '</select>' : '') +
      '<div class="two"><div><label class="f">Teks baris abu-abu</label><input name="gray" value="' + esc(s.gray) + '" placeholder="Students are able to:"></div>' +
      (bi ? '<div><label class="f">Teks Arab baris abu-abu</label><input name="grayAr" class="ar" value="' + esc(s.grayAr) + '"></div>' : '<div></div>') + '</div>';
    if (s.kind === 'general' || s.kind === 'english') h += '<label class="f">Gaya komentar otomatis</label><select name="style"><option value="verb"' + (s.style === 'verb' ? ' selected' : '') + '>Dari sub topic (“should maintain the ability to …”)</option><option value="topic"' + (s.style === 'topic' ? ' selected' : '') + '>Dari nama topic</option></select>' +
      '<label class="check"><input type="checkbox" name="ielts"' + (s.ielts ? ' checked' : '') + '> Tampilkan tabel nilai IELTS Practice</label>';
    if (s.kind === 'sed') {
      const x = s.sed || {};
      h += '<h2 style="margin-top:16px">Halaman Social Emotional Development</h2><div class="two"><div><label class="f">Kepala sekolah</label><input name="principal" value="' + esc(x.principal) + '"></div><div><label class="f">Tempat</label><input name="place" value="' + esc(x.place) + '"></div></div>' +
        '<div class="two"><div><label class="f">Tanggal rapor</label><input type="date" name="date" value="' + esc(x.date) + '"></div><div><label class="f">Koreksi Hijriah</label><select name="hadj">' + [-2, -1, 0, 1, 2].map(v => '<option value="' + v + '"' + (Number(x.hadj) === v ? ' selected' : '') + '>' + (v > 0 ? '+' : '') + v + ' hari</option>').join('') + '</select></div></div>' +
        '<div class="two"><div><label class="f">Tanggal Hijriah</label><input name="hijri" value="' + esc(x.hijri) + '" placeholder="Rajab 10th, 1448 H"></div><div><label class="f">Tanggal Masehi</label><input name="masehi" value="' + esc(x.masehi) + '" placeholder="December 18th, 2026 M"></div></div>' +
        '<label class="check"><input type="checkbox" name="showProm"' + (x.showProm !== false ? ' checked' : '') + '> Tampilkan bagian PROMOTION (rapor kenaikan kelas)</label>';
    }
    h += '<button class="btn primary block" style="margin-top:12px">Simpan pengaturan</button></form>';
    h += '<div class="card"><button class="btn danger" data-act="delSubj">Hapus mapel ini</button><p class="hint">Hanya wali kelas / admin. Semua nilai mapel ini ikut terhapus.</p></div>';
    return h;
  }
  /* tanggal rapor -> teks Masehi & Hijriah (kalender Ummul Qura), sama seperti aplikasi lama */
  const HM = ['Muharram', 'Safar', 'Rabi’ul Awwal', 'Rabi’ul Akhir', 'Jumadil Awwal', 'Jumadil Akhir', 'Rajab', 'Sya’ban', 'Ramadhan', 'Syawal', 'Dzulqa’dah', 'Dzulhijjah'];
  const GM = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const ord = n => { const v = n % 100; return n + (v >= 11 && v <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'); };
  function sedDates(iso, adj) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); if (!m) return null;
    const y = +m[1], mo = +m[2], dd = +m[3], out = { masehi: GM[mo - 1] + ' ' + ord(dd) + ', ' + y + ' M', hijri: '' };
    try {
      const t = new Date(Date.UTC(y, mo - 1, dd, 12) + (Number(adj) || 0) * 864e5), p = {};
      new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' }).formatToParts(t).forEach(x => { p[x.type] = x.value; });
      const hm = parseInt(p.month, 10), hd = parseInt(p.day, 10), hy = parseInt(p.year, 10);
      if (hm >= 1 && hm <= 12) out.hijri = HM[hm - 1] + ' ' + ord(hd) + ', ' + hy + ' H';
    } catch (e) { /* browser tanpa kalender Islam */ }
    return out;
  }

  function compEditorRow(c, i, kind) {
    const bi = kind === 'tahfizh' || kind === 'arabic' || kind === 'islamic';
    return '<div class="ced" data-i="' + i + '" data-id="' + (c.id || 0) + '"><div class="hd"><b>C' + (i + 1) + '</b>' +
      '<button type="button" class="btn sm" data-act="up">↑</button><button type="button" class="btn sm" data-act="down">↓</button><button type="button" class="btn sm" data-act="ins">+</button><button type="button" class="btn sm danger" data-act="rm">✕</button></div>' +
      (kind !== 'tahfizh' && kind !== 'sed' ? '<input data-k="group" placeholder="Judul bagian (opsional — memulai tabel baru)" value="' + esc(c.group) + '">' : '') +
      (bi ? '<input data-k="ar" class="ar" placeholder="' + (kind === 'tahfizh' ? 'سورة …' : 'Teks Arab') + '" value="' + esc(c.ar) + '"><input data-k="en" placeholder="' + (kind === 'tahfizh' ? 'QS. At Tahrim: 1 – 12' : 'Teks English') + '" value="' + esc(c.en) + '">'
        : '<input data-k="topic" placeholder="' + (kind === 'sed' ? 'mis. treat others politely' : 'Topic / competency') + '" value="' + esc(c.topic) + '">' +
          (kind === 'sed' ? '' : '<textarea data-k="subs" placeholder="Sub topic — satu per baris (opsional)">' + esc((c.subs || []).join('\n')) + '</textarea>')) + '</div>';
  }
  function subjComps(d) {
    const s = d.subject;
    return '<div class="card"><h2>Competencies (urutan = kolom C1, C2, … di Excel)</h2><div id="ced">' + s.comps.map((c, i) => compEditorRow(c, i, s.kind)).join('') + '</div>' +
      '<div class="btns"><button class="btn" data-act="addComp">+ Tambah competency</button><button class="btn primary" data-act="saveComps">Simpan competencies</button><button class="btn purple" data-act="copyComps">Pakai juga di kelas lain</button></div>' +
      '<p class="hint">Mengubah teks tidak menghapus nilai. Menghapus satu competency akan menghapus nilai competency itu.</p></div>';
  }
  function readComps() {
    return [...document.querySelectorAll('#ced .ced')].map(el => {
      const g = k => { const x = el.querySelector('[data-k="' + k + '"]'); return x ? x.value : ''; };
      return { id: Number(el.getAttribute('data-id')) || 0, group: g('group'), topic: g('topic'), ar: g('ar'), en: g('en'), subs: g('subs').split('\n').map(x => x.trim()).filter(Boolean) };
    });
  }
  function subjTemplate(d) {
    const s = d.subject, t = s.ctpl || {}, ar = s.kind === 'tahfizh' || s.kind === 'arabic' || s.kind === 'islamic';
    const F = [['A', 'Capaian A — sangat baik'], ['B', 'Capaian B — baik'], ['C', 'Capaian C — cukup'], ['D', 'Capaian D — perlu bimbingan'], ['kuat', 'Kalimat kekuatan → {kalimat_kuat}'], ['lemah', 'Kalimat perbaikan → {kalimat_lemah}']];
    return '<div class="card"><h2>Template komentar mapel ini</h2><label class="check"><input type="checkbox" id="ctOn"' + (t.on ? ' checked' : '') + '> Pakai template saya untuk komentar otomatis</label>' +
      '<p class="hint">Aplikasi memilih teks sesuai rata-rata nilai siswa, lalu mengisi kode {…}. Tulis beberapa variasi dipisah baris <b>---</b> agar komentar antarsiswa tidak sama persis.</p>' +
      '<div class="btns" id="ctTags" style="margin:8px 0">' + d.tags.map(g => '<button type="button" class="btn sm" data-tag="' + esc(g) + '">' + esc(g) + '</button>').join('') + '</div>' +
      F.map(f => '<label class="f">' + esc(f[1]) + '</label><textarea data-ct="' + f[0] + '" dir="' + (ar ? 'rtl' : 'auto') + '" rows="3">' + esc(t[f[0]] || '') + '</textarea>').join('') +
      '<div class="btns" style="margin-top:10px"><button class="btn primary" data-act="saveTpl">Simpan template</button><button class="btn" data-act="sampleTpl">Isi contoh</button><button class="btn" data-act="resetCm">Terapkan ke semua siswa</button><button class="btn purple" data-act="copyTpl">Pakai juga di kelas lain</button></div></div>';
  }
  function subjExcel(d) {
    const s = d.subject;
    return '<div class="card"><h2>Excel nilai mapel ini</h2><p class="hint">Unduh template (berisi nilai yang sudah ada), isi kolom C1, C2, … dengan angka 0–100 atau huruf A/B/C/D/NA, lalu unggah kembali. Siswa dicocokkan lewat NIS, lalu nama.</p>' +
      '<div class="btns"><a class="btn orange" href="/api/subjects/' + s.id + '/excel">⬇ Unduh template / ekspor</a><button class="btn green" data-act="impXls">⬆ Impor nilai Excel</button></div><div id="impRes" class="hint" style="margin-top:8px"></div></div>';
  }
  async function copyDialog(id, what) {
    const list = await API.get('/api/subjects/' + id + '/copy-targets');
    if (!list.length) { toast('Tidak ada mapel yang sama di kelas lain tingkat ini.', true); return; }
    dialog('<h3 style="margin-top:0">Salin ' + (what === 'comps' ? 'competencies' : 'template komentar') + ' ke kelas lain</h3>' + list.map(t => '<label class="check"><input type="checkbox" name="t" value="' + t.id + '"> Kelas ' + esc(t.class_name) + '</label>').join('') +
      '<p class="hint">Isi di kelas tujuan akan diganti. Nilai yang sudah ada tetap mengikuti urutan C1, C2, ….</p>',
      async f => { const targets = [...f.querySelectorAll('input[name=t]:checked')].map(x => Number(x.value)); const r = await API.post('/api/subjects/' + id + '/copy', { what, targets }); toast('Disalin ke ' + r.copied + ' kelas'); }, 'Salin');
  }
  function bindSubject(id, tab, d) {
    const s = d.subject;
    const sf = document.getElementById('sf');
    if (sf) {
      if (sf.date) sf.date.onchange = sf.hadj.onchange = () => { const r = sedDates(sf.date.value, sf.hadj.value); if (r) { sf.masehi.value = r.masehi; if (r.hijri) sf.hijri.value = r.hijri; } };
      sf.onsubmit = async e => {
        e.preventDefault();
        const v = n => sf[n] ? sf[n].value : undefined;
        const b = { title: v('title'), arTitle: v('arTitle'), page: v('page') || null, kind: v('kind'), teacher: v('teacher'), gray: v('gray'), grayAr: v('grayAr'), style: v('style') };
        if (sf.teacherUserId) b.teacherUserId = sf.teacherUserId.value || null;
        if (sf.ielts) b.ielts = sf.ielts.checked;
        if (s.kind === 'sed') b.sed = { principal: v('principal'), place: v('place'), date: v('date'), hadj: v('hadj'), hijri: v('hijri'), masehi: v('masehi'), showProm: sf.showProm.checked };
        try { await API.put('/api/subjects/' + id, b); toast('Pengaturan tersimpan'); viewSubject(id, tab); } catch (er) { toast(er.message, true); }
      };
    }
    let ctLast = null;
    main().addEventListener('focusin', e => { if (e.target.getAttribute && e.target.getAttribute('data-ct')) ctLast = e.target; });
    main().onclick = async e => {
      const tg = e.target.closest('[data-tag]');
      if (tg && ctLast) { const tag = tg.getAttribute('data-tag'), a = ctLast.selectionStart || 0; ctLast.value = ctLast.value.slice(0, a) + tag + ctLast.value.slice(ctLast.selectionEnd || a); ctLast.focus(); return; }
      const t = e.target.closest('[data-act]'); if (!t) return;
      const a = t.getAttribute('data-act');
      try {
        if (a === 'delSubj') confirmBox('Hapus mapel ' + s.title + ' beserta semua nilainya?', async () => { await API.del('/api/subjects/' + id); location.hash = '#/class/' + s.classId + '/mapel'; }, 'Hapus');
        if (['up', 'down', 'ins', 'rm', 'addComp'].includes(a)) {
          const list = readComps(), i = t.closest('.ced') ? Number(t.closest('.ced').getAttribute('data-i')) : list.length;
          if (a === 'up' && i > 0) list.splice(i - 1, 0, list.splice(i, 1)[0]);
          if (a === 'down' && i < list.length - 1) list.splice(i + 1, 0, list.splice(i, 1)[0]);
          if (a === 'ins') list.splice(i + 1, 0, { id: 0, subs: [] });
          if (a === 'rm') list.splice(i, 1);
          if (a === 'addComp') list.push({ id: 0, subs: [] });
          document.getElementById('ced').innerHTML = list.map((c, k) => compEditorRow(c, k, s.kind)).join('');
        }
        if (a === 'saveComps') { await API.put('/api/subjects/' + id + '/competencies', { comps: readComps() }); toast('Competencies tersimpan'); viewSubject(id, tab); }
        if (a === 'copyComps') copyDialog(id, 'comps');
        if (a === 'copyTpl') copyDialog(id, 'ctpl');
        if (a === 'saveTpl' || a === 'sampleTpl') {
          const ct = { on: document.getElementById('ctOn').checked };
          document.querySelectorAll('[data-ct]').forEach(x => { ct[x.getAttribute('data-ct')] = x.value; });
          if (a === 'sampleTpl') { Object.assign(ct, d.sample, { on: true }); }
          await API.put('/api/subjects/' + id, { ctpl: ct }); toast('Template tersimpan'); viewSubject(id, tab);
        }
        if (a === 'resetCm') confirmBox('Buat ulang komentar SEMUA siswa di mapel ini secara otomatis? Komentar yang diedit manual akan diganti.', async () => { const r = await API.post('/api/subjects/' + id + '/reset-comments'); toast(r.changed + ' komentar diperbarui'); }, 'Terapkan');
        if (a === 'impXls') pickFile('.xlsx', async file => {
          try { const r = await API.upload('/api/subjects/' + id + '/excel', file); document.getElementById('impRes').innerHTML = '✓ ' + r.imported + ' siswa diperbarui' + (r.missing.length ? '<br>Tidak ditemukan: ' + esc(r.missing.join(', ')) : ''); S.subj = null; }
          catch (er) { toast(er.message, true); }
        });
      } catch (er) { toast(er.message, true); }
    };
  }

  /* ===================== PENILAIAN SATU SISWA ===================== */
  async function viewGrade(sid, stuId) {
    const d = await loadSubj(sid), s = d.subject;
    const idx = d.students.findIndex(x => x.id === Number(stuId));
    if (idx < 0) throw new Error('Siswa tidak ditemukan.');
    const st = d.students[idx];
    const rec = await API.get('/api/subjects/' + sid + '/records/' + stuId);
    const comps = rec.ownComps || s.comps;
    const tf = s.kind === 'tahfizh', edit = d.edit;
    let h = '<div class="who"><button class="btn sm" data-act="prev"' + (idx ? '' : ' disabled') + '>◀</button><div class="nm"><b>' + esc(st.name) + '</b><span class="hint">' + (idx + 1) + ' / ' + d.students.length + ' · NIS ' + esc(st.nis || '-') + '</span></div><button class="btn sm primary" data-act="next"' + (idx < d.students.length - 1 ? '' : ' disabled') + '>▶</button></div>';
    if (edit) h += '<div class="qfill"><span class="hint">Isi semua:</span>' + GR4.map(g => '<button class="btn sm" data-fill="' + g + '">' + g + '</button>').join('') + '<button class="btn sm danger" data-fill="">Kosongkan</button></div>';
    let lastGroup = null;
    comps.forEach((c, i) => {
      h += '<div class="comp">';
      if (c.group && c.group !== lastGroup) h += '<div class="grp' + (isAr(c.group) ? ' ar' : '') + '">' + esc(c.group) + '</div>';
      lastGroup = c.group || lastGroup;
      if (c.ar) h += '<div class="ct ar">' + (i + 1) + '. ' + esc(c.ar) + '</div>';
      if (c.en) h += '<div class="hint">' + esc(c.en) + '</div>';
      if (c.topic) h += '<div class="ct">' + (i + 1) + '. ' + esc(c.topic) + '</div>';
      if (c.subs && c.subs.length) h += '<ul>' + c.subs.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>';
      (tf ? [0, 1, 2] : [null]).forEach(k => {
        const key = k == null ? String(c.id) : c.id + '#' + k, cur = rec.ratings[key];
        if (tf) h += '<div class="asp">' + ASP[k] + '</div>';
        h += '<div class="gbar' + (tf ? ' four' : '') + '">' + (tf ? GR4 : GR).map(g => '<button class="gb" data-key="' + key + '" data-g="' + g + '" aria-pressed="' + (cur === g) + '"' + (edit ? '' : ' disabled') + '>' + g + '</button>').join('') + '</div>';
        if (!tf && (s.kind === 'general' || s.kind === 'english')) h += '<div class="row" style="margin-top:6px"><span class="hint">Nilai angka (opsional)</span><input class="score" type="number" inputmode="decimal" min="0" max="100" step="0.1" data-score="' + key + '" value="' + (rec.scores[key] != null ? rec.scores[key] : '') + '"' + (edit ? '' : ' disabled') + '></div>';
      });
      h += '</div>';
    });
    const x = rec.x || {};
    if (s.kind === 'english' && s.ielts) h += '<div class="card"><h2>IELTS Practice</h2><div class="two">' + [['L', 'Listening'], ['R', 'Reading'], ['W', 'Writing'], ['S', 'Speaking'], ['O', 'Overall (kosong = otomatis ' + (x.Ocalc || '-') + ')']].map(k =>
      '<div><label class="f">' + k[1] + '</label><input type="number" step="0.5" min="0" max="9" data-x="' + k[0] + '" value="' + (x[k[0]] != null ? x[k[0]] : '') + '"></div>').join('') + '</div></div>';
    if (s.kind === 'sed') h += '<div class="card"><h2>Kehadiran & kenaikan</h2><div class="two">' + [['sick', 'Sakit (hari)'], ['perm', 'Izin (hari)'], ['abs', 'Alpa (hari)']].map(k =>
      '<div><label class="f">' + k[1] + '</label><input type="number" min="0" data-x="' + k[0] + '" value="' + (x[k[0]] != null ? x[k[0]] : '') + '"></div>').join('') +
      '<div><label class="f">Promotion</label><select data-x="prom"><option value="">—</option><option value="yes"' + (x.prom === 'yes' ? ' selected' : '') + '>Promoted</option><option value="no"' + (x.prom === 'no' ? ' selected' : '') + '>Not Promoted</option></select></div></div></div>';
    if (tf) h += '<div class="card"><label class="f">Nama guru Tahfizh khusus siswa ini (kosong = ' + esc(s.teacher || 'nama guru mapel') + ')</label><input data-teacher value="' + esc(rec.teacher) + '"></div>';
    h += '<div class="card"><h2>Komentar</h2><textarea id="cm" dir="auto"' + (edit ? '' : ' readonly') + '>' + esc(rec.comment) + '</textarea>' +
      '<label class="check"><input type="checkbox" id="auto"' + (rec.auto ? ' checked' : '') + (edit ? '' : ' disabled') + '> Komentar otomatis (ikut berubah saat nilai diubah)</label>' +
      (edit ? '<button class="btn sm" data-act="regen">↻ Buat ulang komentar</button>' : '') + '<div class="save-st" id="sst"></div></div>';
    h += '<div class="btns"><a class="btn" href="#/report/' + s.classId + '/' + st.id + '">👁 Lihat rapor siswa ini</a></div>';
    shell(s.title + ' · Kelas ' + s.className, st.name, h, { back: true });
    bindGrade(sid, d, st, idx, rec);
  }
  function bindGrade(sid, d, st, idx, rec) {
    const sst = document.getElementById('sst'), cm = document.getElementById('cm'), auto = document.getElementById('auto');
    let pending = { ratings: {}, scores: {}, x: {} };
    const status = (t, cls) => { sst.textContent = t; sst.className = 'save-st ' + (cls || ''); };
    async function flush() {
      const body = pending; pending = { ratings: {}, scores: {}, x: {} };
      status('Menyimpan…');
      try {
        const r = await API.put('/api/subjects/' + sid + '/records/' + st.id, body);
        if (r.auto && document.activeElement !== cm) cm.value = r.comment;
        const p = d.students[idx].progress; p.rated = r.rated; p.total = r.total; p.auto = r.auto;
        status('Tersimpan ✓', 'ok');
      } catch (e) { status(e.message, 'err'); }
    }
    const later = debounce(flush, 600);
    main().onclick = async e => {
      const g = e.target.closest('.gb');
      if (g && !g.disabled) {
        const key = g.getAttribute('data-key'), on = g.getAttribute('aria-pressed') === 'true';
        document.querySelectorAll('.gb[data-key="' + key + '"]').forEach(b => b.setAttribute('aria-pressed', 'false'));
        if (!on) g.setAttribute('aria-pressed', 'true');
        pending.ratings[key] = on ? null : g.getAttribute('data-g');
        later(); return;
      }
      const f = e.target.closest('[data-fill]');
      if (f) {
        status('Menyimpan…');
        try { await API.post('/api/subjects/' + sid + '/records/' + st.id + '/fill', { grade: f.getAttribute('data-fill') || null }); viewGrade(sid, st.id); } catch (er) { toast(er.message, true); }
        return;
      }
      const t = e.target.closest('[data-act]'); if (!t) return;
      const a = t.getAttribute('data-act');
      if (a === 'prev' || a === 'next') { await flush(); location.hash = '#/grade/' + sid + '/' + d.students[idx + (a === 'prev' ? -1 : 1)].id; }
      if (a === 'regen') { auto.checked = true; pending.auto = true; await flush(); }
    };
    main().oninput = e => {
      const t = e.target;
      if (t.hasAttribute('data-score')) { pending.scores[t.getAttribute('data-score')] = t.value; later(); }
      if (t.hasAttribute('data-x')) { pending.x[t.getAttribute('data-x')] = t.value; later(); }
      if (t.hasAttribute('data-teacher')) { pending.teacher = t.value; later(); }
      if (t === cm) { auto.checked = false; pending.auto = false; pending.comment = cm.value; later(); }
    };
    main().onchange = e => {
      const t = e.target;
      if (t.tagName === 'SELECT' && t.hasAttribute('data-x')) { pending.x[t.getAttribute('data-x')] = t.value; later(); }
      if (t === auto) { pending.auto = auto.checked; if (!auto.checked) pending.comment = cm.value; flush(); }
    };
    /* geser kiri/kanan untuk pindah siswa */
    let x0 = null;
    main().addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    main().addEventListener('touchend', e => {
      if (x0 == null || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
      const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 90) { const b = document.querySelector('[data-act="' + (dx < 0 ? 'next' : 'prev') + '"]'); if (b && !b.disabled) b.click(); }
    }, { passive: true });
    window.onbeforeunload = () => (Object.keys(pending.ratings).length || pending.comment !== undefined) ? 'Perubahan belum tersimpan' : undefined;
  }

  /* ===================== RAPOR (SIAP CETAK) ===================== */
  async function viewReport(cid, stuId) {
    const d = await API.get('/api/reports/class/' + cid + '/student/' + stuId);
    const cls = await API.get('/api/classes/' + cid);
    const idx = cls.students.findIndex(x => x.id === Number(stuId));
    const nav = '<div class="who noprint"><button class="btn sm" data-go="' + (idx > 0 ? cls.students[idx - 1].id : '') + '"' + (idx > 0 ? '' : ' disabled') + '>◀</button><div class="nm"><b>' + esc(d.student.name) + '</b><span class="hint">' + (idx + 1) + ' / ' + cls.students.length + ' · ' + d.pages.length + ' halaman</span></div>' +
      '<button class="btn sm orange" data-act="print">🖨 Cetak / PDF</button><button class="btn sm" data-go="' + (idx < cls.students.length - 1 ? cls.students[idx + 1].id : '') + '"' + (idx < cls.students.length - 1 ? '' : ' disabled') + '>▶</button></div>';
    const pages = window.ReportRender ? window.ReportRender(d) : '';
    shell('Rapor ' + d.student.name, 'Kelas ' + d.cls.name, nav + '<p class="hint noprint">Tampilan cetak HTML. Gunakan “Cetak / PDF” lalu pilih “Simpan sebagai PDF”, ukuran A4, margin “Tidak ada”.</p><div class="sheets">' + pages + '</div>', { back: true });
    main().onclick = e => {
      const g = e.target.closest('[data-go]'); if (g && g.getAttribute('data-go')) { location.hash = '#/report/' + cid + '/' + g.getAttribute('data-go'); return; }
      if (e.target.closest('[data-act="print"]')) window.print();
    };
  }

  /* ===================== ADMIN ===================== */
  async function viewAdmin(tab) {
    tab = tab || 'users';
    let h = tabs('#/admin/', [['users', 'Pengguna'], ['kelas', 'Kelas & wali'], ['tahun', 'Tahun ajaran'], ['pengaturan', 'Pengaturan'], ['log', 'Log']], tab);
    if (tab === 'users') {
      const u = await API.get('/api/admin/users');
      h += '<button class="btn primary block" data-act="addUser" style="margin-bottom:10px">+ Pengguna baru</button><div class="list">' + u.map(x =>
        '<div class="item" data-act="editUser" data-id="' + x.id + '"><div class="main"><div class="t">' + esc(x.full_name) + (x.is_active ? '' : ' <span class="badge warn">nonaktif</span>') + '</div><div class="s">' + esc(x.username) + ' · ' + ROLE[x.role] + '</div></div><span class="chev">✎</span></div>').join('') + '</div>';
      shell('Admin', 'Pengguna', h); bindAdminUsers(u); return;
    }
    if (tab === 'kelas') {
      const [cl, users] = await Promise.all([API.get('/api/classes'), API.get('/api/admin/users')]);
      h += '<div class="list">' + cl.classes.map(c => '<div class="item" data-act="editCls" data-id="' + c.id + '"><div class="main"><div class="t">Kelas ' + esc(c.name) + '</div><div class="s">Akun wali: ' + esc(c.homeroom_user || '—') + ' · Nama tercetak: ' + esc(c.homeroom_name || '—') + '</div></div><span class="chev">✎</span></div>').join('') + '</div>';
      shell('Admin', 'Kelas & wali kelas', h);
      main().onclick = e => {
        const t = e.target.closest('[data-act="editCls"]'); if (!t) return;
        const c = cl.classes.find(x => x.id === Number(t.getAttribute('data-id')));
        dialog('<h3 style="margin-top:0">Kelas ' + esc(c.name) + '</h3><label class="f">Akun wali kelas</label><select name="u"><option value="">—</option>' + users.filter(x => x.is_active).map(x => '<option value="' + x.id + '"' + (x.id === c.homeroom_user_id ? ' selected' : '') + '>' + esc(x.full_name) + '</option>').join('') + '</select>' +
          '<label class="f">Nama wali kelas yang tercetak di rapor</label><input name="n" value="' + esc(c.homeroom_name || '') + '">' +
          '<button type="button" class="btn sm" id="seedBtn" style="margin-top:10px">Lengkapi mapel bawaan kelas ini</button>',
          async f => { await API.put('/api/admin/classes/' + c.id, { homeroom_user_id: f.u.value || null, homeroom_name: f.n.value }); toast('Tersimpan'); route(); });
        document.getElementById('seedBtn').onclick = async () => { const r = await API.post('/api/admin/classes/' + c.id + '/seed-subjects'); toast(r.added + ' mapel ditambahkan'); };
      };
      return;
    }
    if (tab === 'tahun') {
      const y = await API.get('/api/admin/years');
      h += '<button class="btn primary block" data-act="addYear" style="margin-bottom:10px">+ Tahun ajaran / semester baru</button><div class="list">' + y.map(x =>
        '<div class="item"><div class="main"><div class="t">' + esc(x.name) + ' · Semester ' + x.semester + '</div></div>' + (x.is_active ? '<span class="badge ok">aktif</span>' : '<button class="btn sm" data-act="actYear" data-id="' + x.id + '">Aktifkan</button>') + '</div>').join('') + '</div>' +
        '<p class="hint">Semester baru = kelas & mapel baru (kosong). Data semester lama tetap tersimpan.</p>';
      shell('Admin', 'Tahun ajaran', h);
      main().onclick = async e => {
        const t = e.target.closest('[data-act]'); if (!t) return;
        if (t.getAttribute('data-act') === 'actYear') { await API.post('/api/admin/years/' + t.getAttribute('data-id') + '/activate'); route(); }
        if (t.getAttribute('data-act') === 'addYear') dialog('<h3 style="margin-top:0">Tahun ajaran baru</h3><label class="f">Tahun</label><input name="n" placeholder="2026/2027" required><label class="f">Semester</label><select name="s"><option>1</option><option>2</option></select>' +
          '<label class="check"><input type="checkbox" name="a" checked> Jadikan aktif</label><label class="check"><input type="checkbox" name="c" checked> Buat 12 kelas & mapel bawaan</label>',
          async f => { await API.post('/api/admin/years', { name: f.n.value, semester: f.s.value, activate: f.a.checked, seedClasses: f.c.checked }); toast('Dibuat'); route(); });
      };
      return;
    }
    if (tab === 'pengaturan') {
      const rows = await API.get('/api/admin/settings');
      const L = { school_name: 'Nama sekolah', footer_doc_no: 'Footer: Document No.', footer_issued: 'Footer: Issued Date', footer_revision: 'Footer: Revision No.', principal_name: 'Nama kepala sekolah', report_place: 'Tempat (tanda tangan)', grade_a_min: 'Nilai minimal A', grade_b_min: 'Nilai minimal B', grade_c_min: 'Nilai minimal C' };
      h += '<form class="card" id="setf">' + rows.map(r => '<label class="f">' + esc(L[r.setting_key] || r.setting_key) + '</label><input name="' + esc(r.setting_key) + '" value="' + esc(r.setting_value) + '">').join('') + '<button class="btn primary block" style="margin-top:12px">Simpan</button></form>';
      shell('Admin', 'Pengaturan sekolah', h);
      document.getElementById('setf').onsubmit = async e => { e.preventDefault(); const b = {}; [...e.target.elements].forEach(x => { if (x.name) b[x.name] = x.value; }); await API.put('/api/admin/settings', b); toast('Tersimpan'); };
      return;
    }
    const logs = await API.get('/api/admin/logs');
    h += '<div class="card"><table class="tbl"><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th></tr>' + logs.map(l => '<tr><td>' + esc(l.created_at) + '</td><td>' + esc(l.full_name || '-') + '</td><td>' + esc(l.action + ' ' + l.entity + ' ' + (l.entity_id || '')) + '</td></tr>').join('') + '</table></div>';
    shell('Admin', 'Log aktivitas', h);
  }
  function userForm(u) {
    u = u || {};
    return '<h3 style="margin-top:0">' + (u.id ? 'Ubah pengguna' : 'Pengguna baru') + '</h3>' +
      (u.id ? '' : '<label class="f">Username</label><input name="username" required autocapitalize="none">') +
      '<label class="f">Nama lengkap</label><input name="full_name" required value="' + esc(u.full_name || '') + '">' +
      '<label class="f">Email</label><input name="email" type="email" value="' + esc(u.email || '') + '">' +
      '<label class="f">Peran</label><select name="role">' + Object.keys(ROLE).map(r => '<option value="' + r + '"' + (u.role === r ? ' selected' : '') + '>' + ROLE[r] + '</option>').join('') + '</select>' +
      '<label class="f">' + (u.id ? 'Password baru (kosongkan bila tidak diganti)' : 'Password (min. 8 karakter)') + '</label><input name="password" type="password" autocomplete="new-password"' + (u.id ? '' : ' required') + '>' +
      (u.id ? '<label class="check"><input type="checkbox" name="active"' + (u.is_active ? ' checked' : '') + '> Akun aktif</label>' : '');
  }
  function bindAdminUsers(list) {
    main().onclick = e => {
      const t = e.target.closest('[data-act]'); if (!t) return;
      if (t.getAttribute('data-act') === 'addUser') dialog(userForm(), async f => { await API.post('/api/admin/users', { username: f.username.value, full_name: f.full_name.value, email: f.email.value, role: f.role.value, password: f.password.value }); toast('Pengguna dibuat'); route(); });
      if (t.getAttribute('data-act') === 'editUser') {
        const u = list.find(x => x.id === Number(t.getAttribute('data-id')));
        dialog(userForm(u), async f => { await API.put('/api/admin/users/' + u.id, { full_name: f.full_name.value, email: f.email.value, role: f.role.value, password: f.password.value || undefined, is_active: f.active.checked }); toast('Tersimpan'); route(); });
      }
    };
  }

  /* ===================== AKUN ===================== */
  function viewAccount() {
    shell('Akun saya', S.user.full_name + ' · ' + ROLE[S.user.role],
      '<form class="card" id="pw"><h2>Ganti password</h2><label class="f">Password lama</label><input name="o" type="password" required autocomplete="current-password"><label class="f">Password baru (min. 8)</label><input name="n" type="password" required autocomplete="new-password"><button class="btn primary block" style="margin-top:12px">Simpan password</button></form>' +
      '<button class="btn block danger" data-act="logout">Keluar</button>');
    document.getElementById('pw').onsubmit = async e => { e.preventDefault(); try { await API.post('/api/auth/change-password', { oldPassword: e.target.o.value, newPassword: e.target.n.value }); toast('Password diganti'); e.target.reset(); } catch (er) { toast(er.message, true); } };
    main().onclick = async e => { if (e.target.closest('[data-act="logout"]')) { await API.post('/api/auth/logout'); S.user = null; location.hash = '#/login'; } };
  }

  /* ===================== ROUTER ===================== */
  async function route() {
    window.onbeforeunload = null;
    const p = (location.hash || '#/').slice(2).split('/');
    if (p[0] === 'login') return viewLogin();
    if (!S.user) {
      try { S.user = (await API.get('/api/auth/me')).user; } catch (e) { return viewLogin(); }
    }
    loading();
    try {
      if (p[0] === 'class') await viewClass(p[1], p[2]);
      else if (p[0] === 'subject') await viewSubject(p[1], p[2]);
      else if (p[0] === 'grade') await viewGrade(p[1], p[2]);
      else if (p[0] === 'report') await viewReport(p[1], p[2]);
      else if (p[0] === 'admin' && S.user.role === 'admin') await viewAdmin(p[1]);
      else if (p[0] === 'akun') viewAccount();
      else await viewHome();
      window.scrollTo(0, 0);
    } catch (e) { errorView(e); }
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-act="back"]')) history.length > 1 ? history.back() : (location.hash = '#/'); });
  window.addEventListener('hashchange', route);
  window.AppRoute = route;
  route();
})();
