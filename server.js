'use strict';
require('dotenv').config();
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const { requireAuth, requireRole } = require('./src/middleware/auth');
const { wrap } = require('./src/utils/http');
const { q } = require('./src/config/db');

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  console.error('JWT_SECRET belum diisi (minimal 16 karakter) di file .env');
  process.exit(1);
}

const app = express();
app.set('trust proxy', 1);               // di belakang Nginx (aaPanel)
app.use(helmet({ contentSecurityPolicy: {
  useDefaults: true,
  directives: { "script-src": ["'self'"], "style-src": ["'self'", "'unsafe-inline'"], "img-src": ["'self'", 'data:'] }
} }));
app.use(compression());
app.use(express.json({ limit: '5mb' }));
app.use(cookieParser());

app.get('/api/health', wrap(async (req, res) => { await q('SELECT 1'); res.json({ ok: true, time: new Date().toISOString() }); }));
app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/admin', requireAuth, require('./src/routes/admin'));
app.use('/api/classes', requireAuth, require('./src/routes/classes'));
app.use('/api/subjects', requireAuth, require('./src/routes/subjects'));
app.use('/api/reports', requireAuth, require('./src/routes/reports'));
app.get('/api/teachers', requireAuth, requireRole('admin', 'wali'), wrap(async (req, res) => {
  res.json(await q("SELECT id, full_name, role FROM users WHERE is_active = 1 AND role IN ('guru','wali','admin') ORDER BY full_name"));
}));

app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1h', index: 'index.html' }));
app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

/* penanganan error terpusat */
app.use((err, req, res, next) => {
  const status = err.status || (err.code === 'LIMIT_FILE_SIZE' ? 413 : 500);
  if (status >= 500) console.error(err);
  const msg = status >= 500 ? 'Terjadi kesalahan di server. Coba lagi atau hubungi admin.' : err.message;
  res.status(status).json({ error: msg });
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log('Syafana Rapor berjalan di port ' + port));
