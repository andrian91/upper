# Prompt ChatGPT — melanjutkan program langsung dari repository GitHub `andrian91/upper`

ChatGPT **membaca dan mengubah repository langsung**, tanpa menempel file. Semua konteks proyek sudah ada di dalam repo:

| File di repo | Gunanya untuk ChatGPT |
|---|---|
| `AGENTS.md` | Aturan & konteks proyek. **Codex membacanya otomatis** setiap tugas. |
| `docs/06_SPESIFIKASI_FITUR.md` | Spesifikasi detail Fitur 1–11 dan S (termasuk ukuran tata letak PDF dari aplikasi lama) |
| `docs/04_HANDOFF_CHATGPT.md` | Arsitektur, daftar API, roadmap |
| `docs/02_STRUKTUR_DATABASE.md` | Tabel & relasi |
| `docs/07_DATA_DUMMY.md` + `scripts/seed-dummy.js` | Data dummy sesuai SYAFANA REPORT GENERATOR untuk menguji setiap fitur |

---

## Langkah 0 — Sambungkan GitHub ke ChatGPT (sekali saja)

**Pilihan A — Codex (disarankan untuk menulis kode):**
1. Buka **chatgpt.com/codex** → *Connect to GitHub* → izinkan akses ke repository **andrian91/upper**.
2. Buat *Environment* untuk repo `andrian91/upper`. Di *Setup script* isi:
   ```bash
   npm install
   # agar Codex bisa menguji dengan database + data dummy:
   sudo apt-get update -qq && sudo apt-get install -y -qq mariadb-server
   sudo service mariadb start || (sudo mkdir -p /run/mysqld && sudo chown mysql:mysql /run/mysqld && (sudo mysqld_safe --user=mysql &) && sleep 6)
   sudo mysql -e "CREATE DATABASE IF NOT EXISTS syafana_rapor CHARACTER SET utf8mb4; CREATE USER IF NOT EXISTS 'syafana_rapor'@'localhost' IDENTIFIED BY 'testpass123'; GRANT ALL ON syafana_rapor.* TO 'syafana_rapor'@'localhost';"
   cp .env.example .env
   sed -i 's/^DB_PASSWORD=.*/DB_PASSWORD=testpass123/; s/^JWT_SECRET=.*/JWT_SECRET=codex_local_test_secret_1234567890/' .env
   npm run db:init && npm run db:seed && npm run db:dummy
   ```
3. Codex mengerjakan tugas di salinan repo, lalu Anda menekan **Create PR** → periksa → **Merge** di GitHub.

**Pilihan B — Chat ChatGPT biasa dengan konektor GitHub:**
1. ChatGPT → *Settings → Apps/Connectors → GitHub* → hubungkan, pilih repo **andrian91/upper**.
2. Di chat, aktifkan GitHub (ikon + / *Use connectors*). ChatGPT bisa membaca repo; perubahan diberikan sebagai file lengkap untuk Anda commit sendiri.

---

## PROMPT MULAI (pertama kali / setiap chat baru)

```
Repository: andrian91/upper (branch main) — aplikasi rapor "Syafana Rapor" (Node.js + Express + MySQL, mobile first),
berjalan di https://regen.syafana.sch.id di server aaPanel.

1. Baca AGENTS.md, README.md, docs/04_HANDOFF_CHATGPT.md, docs/02_STRUKTUR_DATABASE.md, dan docs/06_SPESIFIKASI_FITUR.md.
2. Telusuri kode di server.js, src/ dan public/js/ sampai kamu paham alurnya. Data uji: docs/07_DATA_DUMMY.md (npm run db:dummy).
3. Ikuti semua aturan di AGENTS.md untuk setiap perubahan.
4. Balas dengan: (a) ringkasan arsitektur 5 poin, (b) daftar fitur yang sudah ada,
   (c) hal yang menurutmu perlu diperbaiki lebih dulu (bug/keamanan) bila ada.
Jangan mengubah kode dulu sampai saya memberi tugas.
```

---

## PROMPT FITUR (satu tugas = satu chat / satu tugas Codex)

Ganti `N` dengan nomor fitur:

```
Kerjakan Fitur N dari docs/06_SPESIFIKASI_FITUR.md di repository andrian91/upper.
Ikuti AGENTS.md. Buat branch fitur/<nama-singkat>, commit, lalu buka Pull Request ke main
dengan deskripsi: file yang berubah, cara menguji, dan langkah deploy ke aaPanel.
```

Urutan yang disarankan & prompt siap salin:

| Urutan | Prompt |
|---|---|
| 1 | `Kerjakan Fitur 1 (ekspor PDF rapor dari server + ZIP semua siswa) dari docs/06_SPESIFIKASI_FITUR.md. Ikuti AGENTS.md, buat PR.` |
| 2 | `Kerjakan Fitur 2 (ekspor Word .docx) dari docs/06_SPESIFIKASI_FITUR.md. Pakai ulang tata letak dari Fitur 1. Ikuti AGENTS.md, buat PR.` |
| 3 | `Kerjakan Fitur 3 (dasbor progres penilaian) dari docs/06_SPESIFIKASI_FITUR.md. Ikuti AGENTS.md, buat PR.` |
| 4 | `Kerjakan Fitur 4 (tinjau & edit komentar semua siswa) dari docs/06_SPESIFIKASI_FITUR.md. Ikuti AGENTS.md, buat PR.` |
| 5 | `Kerjakan Fitur 5 (impor akun guru dari Excel + reset password) dari docs/06_SPESIFIKASI_FITUR.md. Ikuti AGENTS.md, buat PR.` |
| 6 | `Kerjakan Fitur 11 (migrasi database berversi + tes API) dari docs/06_SPESIFIKASI_FITUR.md. Ikuti AGENTS.md, buat PR.` |
| 7 | `Kerjakan Fitur S (pengamanan sebelum dipakai semua guru) dari docs/06_SPESIFIKASI_FITUR.md. Ikuti AGENTS.md, buat PR.` |
| 8 | `Kerjakan Fitur 7 (PWA + simpan saat sinyal lemah) dari docs/06_SPESIFIKASI_FITUR.md. Ikuti AGENTS.md, buat PR.` |
| 9 | `Kerjakan Fitur 6 (kirim rapor ke Google Drive) dari docs/06_SPESIFIKASI_FITUR.md. Ikuti AGENTS.md, buat PR.` |
| 10 | `Kerjakan Fitur 8 (login dari EduCore / SSO) dari docs/06_SPESIFIKASI_FITUR.md. EduCore dibangun dengan: <isi teknologinya>. Ikuti AGENTS.md, buat PR.` |
| 11 | `Kerjakan Fitur 9 (sinkron guru & siswa dari EduCore) dari docs/06_SPESIFIKASI_FITUR.md. Contoh JSON API EduCore: <tempel>. Ikuti AGENTS.md, buat PR.` |
| 12 | `Kerjakan Fitur 10 (jalan di educore.syafana.sch.id/rapor) dari docs/06_SPESIFIKASI_FITUR.md. Ikuti AGENTS.md, buat PR.` |

---

## PROMPT UJI DENGAN DATA DUMMY

```
Di repository andrian91/upper: jalankan npm run db:init, db:seed, dan db:dummy, lalu uji alur di docs/07_DATA_DUMMY.md bagian
"Skenario uji" lewat API (curl). Laporkan yang gagal atau janggal, perbaiki sesuai AGENTS.md, buat PR.
```

## PROMPT PERUBAHAN KECIL (permintaan guru)

```
Di repository andrian91/upper: <tulis permintaannya, mis. "di layar penilaian tampilkan kode C1, C2 di depan nama competency">.
Cari sendiri file yang perlu diubah, buat perubahan sekecil mungkin sesuai AGENTS.md, buat PR.
```

## PROMPT PERBAIKAN ERROR

```
Ada error di regen.syafana.sch.id (repository andrian91/upper, branch main).
Langkah: <apa yang dilakukan, oleh peran apa (admin/wali/guru), di layar mana>
Pesan di layar: <...>
Log server (Node Project → Log / pm2 logs): <tempel 30–50 baris>
Telusuri kodenya di repo, jelaskan penyebab singkat, perbaiki sesuai AGENTS.md, buat PR.
```

## PROMPT REVIEW PULL REQUEST

```
Review Pull Request #<nomor> di andrian91/upper sebagai reviewer ketat: bug, keamanan
(SQL injection, akses data kelas lain, XSS tanpa esc(), inline script yang melanggar CSP), query N+1,
dan kepatuhan pada AGENTS.md. Beri temuan dari yang paling parah, lalu perbaiki langsung di branch PR tersebut.
```

## PROMPT MEMPERBARUI DOKUMEN (setelah beberapa fitur selesai)

```
Perbarui README.md, docs/01_MODUL_PENGGUNAAN.md, docs/04_HANDOFF_CHATGPT.md dan AGENTS.md di andrian91/upper
agar sesuai dengan kode terbaru di main (fitur baru, endpoint baru, tabel baru). Tandai fitur yang sudah selesai
di docs/06_SPESIFIKASI_FITUR.md. Buat PR.
```

---

## Setelah PR di-merge: pasang di server

Terminal aaPanel:
```bash
cd /www/wwwroot/regen.syafana.sch.id
git pull origin main
npm install --omit=dev
# bila PR menambah migrasi: npm run db:migrate  (atau jalankan file SQL baru di database/)
```
Lalu **Restart** di Website → Node Project, dan cek `https://regen.syafana.sch.id/api/health`.
