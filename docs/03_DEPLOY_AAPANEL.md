# Instalasi di Server aaPanel

Kebutuhan: VPS Linux dengan aaPanel, **Node.js 18 atau lebih baru**, **MySQL 8 / MariaDB 10.6+**, Nginx, dan sebuah (sub)domain, mis. `rapor.sekolah.sch.id`.

## 1. Pasang perangkat dari App Store aaPanel
1. **App Store** → pasang **Nginx**, **MySQL** (8.0 disarankan), dan **Node.js version manager** (atau *PM2 Manager*).
2. Di *Node.js version manager*, pasang Node **v20 LTS** dan jadikan default.

## 2. Buat database
1. **Databases → Add database**.
2. Nama database: `syafana_rapor`, user: `syafana_rapor`, password: buat yang kuat. Akses: *Local server*.
3. Pastikan charset **utf8mb4**.

## 3. Unggah kode
1. **Files** → buka `/www/wwwroot/` → buat folder `syafana-rapor`.
2. Unggah file ZIP proyek lalu **Unzip** di folder tersebut (folder `node_modules` tidak perlu diunggah).
3. Salin `.env.example` menjadi `.env`, lalu edit:
   ```
   NODE_ENV=production
   PORT=3000
   DB_HOST=127.0.0.1
   DB_USER=syafana_rapor
   DB_PASSWORD=<password database>
   DB_NAME=syafana_rapor
   JWT_SECRET=<teks acak minimal 32 karakter>
   FIXED_LOGIN=on            # login sementara vp / bella
   ACADEMIC_YEAR=2026/2027
   SEMESTER=1
   ```
   Teks acak untuk `JWT_SECRET` bisa dibuat di Terminal: `openssl rand -hex 32`.

## 4. Pasang dependensi & isi database
Buka **Terminal** aaPanel:
```bash
cd /www/wwwroot/syafana-rapor
npm install --omit=dev
npm run db:init      # membuat semua tabel
npm run db:seed      # akun admin + tahun ajaran + 12 kelas + mapel bawaan
npm run db:dummy     # (opsional, masa uji coba) data dummy — hapus dengan: npm run db:dummy:reset
npm test             # uji cepat mesin komentar (opsional)
```

## 5. Jalankan sebagai layanan
**Cara A — menu Website → Node Project (aaPanel 7):**
1. **Website → Node Project → Add Node project**.
2. *Project directory*: `/www/wwwroot/syafana-rapor`, *Startup file / command*: `server.js` (atau `npm start`), *Port*: `3000`, *Node version*: v20.
3. Isi *Domain*: `rapor.sekolah.sch.id`. aaPanel otomatis membuat reverse proxy Nginx.
4. Centang *Start on boot*.

**Cara B — PM2 manual:**
```bash
npm install -g pm2
pm2 start ecosystem.config.js
pm2 save && pm2 startup
```
Lalu **Website → Add site** untuk domain itu, buka **Reverse proxy → Add**, target `http://127.0.0.1:3000`.

## 6. Aktifkan HTTPS
Website → domain → **SSL → Let’s Encrypt** → centang domain → **Apply**, lalu aktifkan **Force HTTPS**. Login guru wajib lewat HTTPS.

## 7. Pengaturan Nginx yang disarankan
Di konfigurasi situs (Website → domain → Config) tambahkan di dalam blok `server`:
```nginx
client_max_body_size 30m;           # impor Excel / JSON
proxy_read_timeout 120s;
```

## 8. Cadangan otomatis
**Cron → Add task → Backup database** → pilih `syafana_rapor`, setiap hari pukul 23:00, simpan 30 salinan.

## 9. Pembaruan aplikasi
```bash
cd /www/wwwroot/syafana-rapor
# unggah/timpa file baru (jangan timpa .env)
npm install --omit=dev
pm2 restart syafana-rapor      # atau tombol Restart di Node Project
```
Bila versi baru menambah tabel/kolom, jalankan file migrasi di folder `database/` yang disertakan.

## 10. Cek kesehatan
Buka `https://rapor.sekolah.sch.id/api/health` → harus muncul `{"ok":true,...}`.
Log aplikasi: Node Project → *Log*, atau `pm2 logs syafana-rapor`.
