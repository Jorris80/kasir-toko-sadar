# Kasir Toko — Aplikasi UMKM (Google Sheets + Apps Script)

Aplikasi kasir sederhana untuk toko kecil/UMKM: daftar barang, stok, scan barcode, kasir (tunai & bon), hutang-piutang, pengeluaran dengan bukti, dan laporan keuangan.

File yang sama (`index.html`) bisa dipakai dalam **dua mode**:

| | Mode A — Apps Script | Mode B — GitHub Pages |
|---|---|---|
| Frontend disajikan oleh | Google Apps Script (HtmlService) | GitHub Pages (statis) |
| Backend | Apps Script | Apps Script (API JSON) |
| `API_URL` di `index.html` | dikosongkan | diisi URL `/exec` |
| Buka lebih cepat | biasa | jauh lebih cepat |
| Bisa jadi PWA / pasang di HP | terbatas | bisa |

---

## Persiapan (wajib untuk kedua mode)

1. Buat Google Sheet baru.
2. Menu **Extensions → Apps Script**.
3. Tempel isi `Code.gs` ke file `Code.gs`.
4. Ubah bagian `CONFIG` di atas: `NAMA_TOKO` dan `ALAMAT_TOKO` (muncul di struk).
5. Jalankan fungsi **`setup()`** sekali, izinkan permission.
   Ini membuat sheet: `Barang`, `Transaksi`, `HutangPiutang`, `Pengeluaran`, serta folder Drive `Foto Barang` dan `Bukti Pengeluaran`.

---

## Mode A — Apps Script (paling sederhana)

1. Di Apps Script, buat file **HTML** baru bernama persis **`index`** (tanpa `.html`).
2. Tempel isi `index.html`. Pastikan di dalamnya:
   ```js
   var API_URL = '';   // dikosongkan
   ```
3. **Deploy → New deployment → Web app**
   - Execute as: **Me**
   - Who has access: sesuai kebutuhan
4. Buka URL yang berakhiran **`/exec`**.

> Setiap kali kode diubah, deploy ulang: **Manage deployments → Edit (ikon pensil) → Version: New version → Deploy**.

---

## Mode B — GitHub Pages (frontend statis, backend GAS)

### 1. Deploy Apps Script sebagai API

- **Deploy → New deployment → Web app**
  - Execute as: **Me**
  - Who has access: **Anyone** ← wajib, agar bisa diakses dari domain GitHub Pages
- Salin URL `/exec`-nya.

File `index` di Apps Script tidak wajib ada untuk mode ini, tapi tidak masalah kalau tetap ada.

### 2. Siapkan repository GitHub

1. Buat repo baru, misalnya `kasir-toko`.
2. Unggah **`index.html`** ke root repo.
3. Buka `index.html`, cari baris berikut di bagian atas `<script>`, lalu isi URL `/exec` tadi:
   ```js
   var API_URL = 'https://script.google.com/macros/s/AKfycb..../exec';
   ```
4. Commit.

### 3. Aktifkan GitHub Pages

- Repo → **Settings → Pages**
- Source: **Deploy from a branch**
- Branch: `main`, folder: `/ (root)` → **Save**
- Tunggu 1–2 menit, situs tersedia di `https://<username>.github.io/kasir-toko/`

### Catatan teknis mode B

- Frontend memanggil backend lewat `POST` dengan `Content-Type: text/plain`. Ini disengaja agar browser **tidak melakukan preflight CORS** (Apps Script tidak bisa menjawab request `OPTIONS`).
- Semua fungsi backend dipanggil lewat satu endpoint: `{"fn":"getItems","arg":null}` → `{"ok":true,"data":...}`.
- Karena akses "Anyone", **siapa saja yang tahu URL `/exec` bisa memanggil API**. Untuk toko pribadi biasanya cukup; bila perlu lebih aman, tambahkan token rahasia (lihat di bawah).

### Opsional: kunci API dengan token

Di `Code.gs`, dalam `doPost`, tambahkan pengecekan sebelum menjalankan fungsi:

```js
const TOKEN = 'ganti-dengan-kata-sandi-panjang';
if (body.token !== TOKEN) throw new Error('Akses ditolak.');
```

Lalu di `index.html`, pada fungsi `call()` di dalam `Server`, sertakan token pada body:

```js
body: JSON.stringify({ fn: fn, arg: arg === undefined ? null : arg, token: 'ganti-dengan-kata-sandi-panjang' })
```

---

## Mode Offline (dirty-queue sync)

Aplikasi menyimpan data terakhir di perangkat (localStorage) dan bisa tetap dipakai tanpa internet:

- **Membuka aplikasi offline** menampilkan data terakhir (barang, laporan, hutang).
- **Transaksi kasir, tambah/edit barang, hutang-piutang, pengeluaran** tetap bisa dilakukan; perubahan masuk **antrian** dan langsung terlihat di layar.
- Banner di bawah header menunjukkan status: `📴 Mode Offline • N menunggu sinkron`.
- Saat internet kembali, perubahan **otomatis disinkron** ke Google Sheet (urut sesuai kejadian), lalu data disegarkan dari server. Ada tombol **Sinkron** manual juga.
- Bila satu perubahan ditolak server (mis. stok bentrok), sinkron berhenti di item itu dan menampilkan `⚠️ N belum tersinkron` dengan tombol **Sinkron** / **Buang**.

**Batasan penting:**
- **Foto/bukti** tidak bisa diunggah saat offline — ditahan di antrian dan baru terunggah ke Drive saat online.
- Agar aplikasi bisa **dibuka** saat benar-benar offline, gunakan **Mode B (GitHub Pages)** karena ada Service Worker (`sw.js`) + `manifest.json` yang menyimpan tampilan aplikasi. Pada **Mode Apps Script**, halaman harus dimuat online dulu; offline hanya bekerja selama tab tetap terbuka.
- Untuk memasang sebagai aplikasi di HP (ikon di home screen): buka versi GitHub Pages di Chrome → menu → **Add to Home screen**.

### File untuk GitHub Pages
Unggah semua file ini ke root repo: `index.html`, `sw.js`, `manifest.json`, `icon.svg`.

---

## Pasang sebagai Aplikasi (PWA)

Hanya berfungsi pada **Mode B (GitHub Pages)** — Apps Script menyajikan halaman di dalam iframe sehingga Service Worker tidak diizinkan.

1. Unggah ke root repo: `index.html`, `sw.js`, `manifest.json`, `icon.svg`.
2. Buka situs GitHub Pages-nya di **Chrome Android** (atau Edge/Chrome desktop).
3. Ketuk tombol **⬇️** di header aplikasi, atau menu browser → **Add to Home screen / Install**.
4. Aplikasi terpasang dengan ikon sendiri, layar penuh tanpa address bar, dan **bisa dibuka walau tanpa internet**.

Shortcut: tekan-tahan ikon aplikasi untuk lompat langsung ke Kasir, Barang, Hutang, atau Laporan.

**Setelah memperbarui kode:** naikkan angka versi di baris pertama `sw.js` (`kasir-toko-v5` → `v6`) supaya perangkat mengambil versi terbaru.

## Kalau tampilan terasa berhenti / tidak merespons

Sudah ditangani sejak versi ini: perpindahan tab tidak lagi menunggu jaringan, setiap panggilan server dibatasi 25 detik, dan error tidak lagi mematikan aplikasi. Bila data terasa basi, ketuk tombol **🔄** di header untuk menyegarkan tanpa perlu me-refresh halaman.

---

## Struktur data (Google Sheet)

| Sheet | Isi |
|---|---|
| `Barang` | ID, Nama, Kategori, Barcode, Stok, Harga Beli, Harga Jual, Diskon %, Selisih, Margin %, Foto ID, Tanggal |
| `Transaksi` | ID, Tanggal, Pelanggan, No HP, Items (JSON), Subtotal, Diskon, Total, Bayar, Kembali, Modal, Laba, Metode |
| `HutangPiutang` | ID, Tipe, Nama, No HP, Keterangan, Jumlah, Terbayar, Sisa, Status, Tanggal, Jatuh Tempo, Riwayat, Tgl Lunas |
| `Pengeluaran` | ID, Tanggal, Keterangan, Kategori, Jumlah, Bukti (JSON) |

---

## Fitur

- **Barang** — stok, barcode, foto (zoom penuh), diskon per barang, margin otomatis, peringatan stok menipis.
- **Kasir** — scan barcode (kamera/foto), harga bisa diubah per transaksi, diskon, **Tunai** atau **Bon**. Bon otomatis jadi piutang.
- **Struk** — bisa di-print dan dikirim via WhatsApp.
- **Hutang & Piutang** — cicilan dengan tanggal, riwayat pembayaran, jatuh tempo, tanggal pelunasan, tagih via WhatsApp.
- **Pengeluaran** — bukti foto/file (banyak sekaligus), tersimpan di Drive.
- **Laporan** — omzet, laba kotor, pengeluaran, **laba bersih**, grafik harian, barang terlaris, riwayat transaksi (edit & hapus, stok ikut disesuaikan).

## Kamera / scan barcode

Scan kamera hanya jalan lewat **HTTPS**. URL `/exec` Apps Script maupun GitHub Pages sudah HTTPS, jadi aman. Bila kamera ditolak browser, gunakan tombol **Scan dari Foto**.
