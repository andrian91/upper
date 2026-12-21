/* Pembungkus fetch ke API + helper kecil yang dipakai semua layar */
(function () {
  'use strict';
  async function req(method, url, body, isForm) {
    const opt = { method, credentials: 'same-origin', headers: {} };
    if (body !== undefined) {
      if (isForm) opt.body = body;
      else { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
    }
    const r = await fetch(url, opt);
    let data = null;
    const ct = r.headers.get('content-type') || '';
    if (ct.includes('application/json')) data = await r.json();
    if (r.status === 401 && !url.includes('/auth/login')) { location.hash = '#/login'; }
    if (!r.ok) throw new Error((data && data.error) || ('Gagal (' + r.status + ')'));
    return data;
  }
  window.API = {
    get: u => req('GET', u), post: (u, b) => req('POST', u, b), put: (u, b) => req('PUT', u, b), del: u => req('DELETE', u),
    upload: (u, file, extra) => { const fd = new FormData(); fd.append('file', file); Object.keys(extra || {}).forEach(k => fd.append(k, extra[k])); return req('POST', u, fd, true); }
  };
  window.esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  window.toast = (msg, err) => {
    const t = document.createElement('div'); t.className = 'toast' + (err ? ' err' : ''); t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), err ? 4500 : 2200);
  };
  window.debounce = (fn, ms) => { let t; return function () { const a = arguments; clearTimeout(t); t = setTimeout(() => fn.apply(null, a), ms); }; };
  window.isAr = s => /[\u0600-\u06FF]/.test(String(s || ''));
})();
