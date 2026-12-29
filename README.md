# Tabunganku

Aplikasi web sederhana untuk mengatur tabungan pribadi. Buat beberapa "celengan"
terpisah sesuai tujuan, catat uang masuk & keluar, dan pantau progres menuju target.

Tampilan pink minimalis dengan **mode terang & gelap**, serta **dua bahasa
(Indonesia / English)** yang bisa diganti kapan saja. Login pakai **email + kata
sandi** (Supabase), dan semua data tersimpan **privat di cloud per akun** —
sinkron otomatis di semua perangkat.

🔗 **Demo:** https://tabunganku-topaz.vercel.app

## Fitur

- **Tabungan terpisah** — satu celengan untuk tiap tujuan (nama, target, disimpan
  di mana, tanggal target opsional, dan warna).
- **Catat uang** masuk (nabung) & keluar (ambil), lengkap dengan riwayat per celengan.
- **Tombol cepat** +50rb / +100rb / +200rb, dengan opsi "Urungkan".
- **Progres & total otomatis** dalam Rupiah, plus grafik perkembangan tabungan.
- **Dipisah otomatis** — tabungan yang "masih diproses" dan yang "sudah tercapai"
  punya bagiannya sendiri. Tabungan tercapai tidak bisa ditambah lagi, hanya bisa
  diambil atau dikelola.
- **Saran menabung** — kalau target punya tanggal, aplikasi menghitung perkiraan
  jumlah per minggu agar tercapai tepat waktu.
- **Dua bahasa** — tombol switch ID/EN di layar masuk & header; pilihan tersimpan.
- **Mode terang & gelap**, otomatis mengikuti sistem atau bisa diganti manual.
- **Notifikasi pop-up** browser saat menabung, menarik, atau target tercapai (opsional).
- **Email transaksi** — ringkasan dikirim ke email kamu lewat EmailJS (opsional).
- **PWA** — bisa dipasang ke Home Screen dan tetap jalan dengan cache offline.
- **Pengaturan** — nama panggilan, email akun, atur notifikasi & email, serta hapus
  semua data atau keluar.

## Konfigurasi

### 1. Supabase (login + penyimpanan cloud)

Buat project di [supabase.com](https://supabase.com), lalu isi di `app.js`:

```js
const SB_URL = "https://xxxx.supabase.co";   // Project URL
const SB_KEY = "sb_publishable_...";          // Publishable (anon) key — aman ditaruh di sini
```

Lalu buat tabel & keamanannya: Supabase → **SQL Editor** → tempel isi
`supabase.sql` → **Run**. File itu membuat tabel `savings` dengan Row Level
Security, jadi tiap akun hanya bisa mengakses datanya sendiri.

> Gunakan **hanya** Publishable/anon key di kode. Service role / secret key dan
> Database Password jangan pernah ditaruh di sini.

### 2. EmailJS (email transaksi — opsional)

Agar email transaksi aktif, isi di `app.js`:

```js
const EMAIL = { publicKey: "...", serviceId: "...", templateId: "..." };
```

Hanya **Public Key** yang dipakai di sisi klien. **Private Key** EmailJS jangan
pernah dimasukkan ke kode atau repo ini.

## Menjalankan

Cukup buka `index.html` di browser, atau jalankan server statis:

```bash
python3 -m http.server 8000
```

Lalu buka http://localhost:8000

## Catatan jujur

- Aplikasi **belum tersambung otomatis** ke saldo GoPay/OVO/Dana/bank. Label seperti
  "GoPay" atau "BCA" hanya penanda lokasi uang; jumlahnya dicatat manual.
- Notifikasi & email bersifat opsional dan diatur per perangkat/akun.

## Struktur

- `index.html` — struktur halaman
- `styles.css` — tampilan (tema terang & gelap)
- `app.js` — logika aplikasi + sistem dua bahasa
- `sw.js`, `manifest.json`, `icon-*.png`, `favicon.svg` — dukungan PWA & ikon
- `supabase.sql` — SQL untuk membuat tabel + keamanan (RLS) di Supabase
