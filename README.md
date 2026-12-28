# Tabunganku

Aplikasi web sederhana untuk menabung. Tampilan hitam–putih minimalis dengan mode terang & gelap. Semua data disimpan di browser kamu sendiri (localStorage) — tidak dikirim ke server mana pun.

## Fitur

- **Tambah tabungan terpisah** — satu "celengan" untuk tiap tujuan (nabung buat apa, target, dan disimpan di mana).
- **Catat uang** masuk (nabung) dan keluar (ambil), lengkap dengan riwayat.
- **Progress & total** otomatis dalam Rupiah.
- **Label e-wallet/bank** (GoPay, OVO, Dana, ShopeePay, Mandiri, BCA, dll) — hanya penanda lokasi uang, bukan koneksi langsung.
- **QR code** — info tabungan, atau menggambar kode QRIS statis yang kamu tempel sendiri.
- **Email kamu** dan **kunci PIN** di menu Pengaturan.

## Catatan jujur

- Aplikasi **belum tersambung otomatis** ke saldo GoPay/OVO/Mandiri/dll. Koneksi *live* ke e-wallet/bank butuh izin resmi merchant + server. Di sini jumlah dicatat manual.
- QR di aplikasi ini **bukan** QRIS pembayaran resmi.
- PIN adalah kunci ringan di satu perangkat, bukan pengaman tingkat bank.

## Menjalankan

Cukup buka `index.html` di browser. Atau jalankan server statis:

```bash
python3 -m http.server 8000
```

Lalu buka http://localhost:8000

## Struktur

- `index.html` — struktur halaman
- `styles.css` — tampilan (tema terang & gelap)
- `app.js` — logika aplikasi
