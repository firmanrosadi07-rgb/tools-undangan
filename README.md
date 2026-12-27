# Tools Undangan — Undangan Digital (Statis)

Tools pembuat undangan digital pernikahan. **100% statis**: tanpa server,
tanpa database, tanpa login, tanpa sistem kredit/pembayaran. Semua data
tersimpan di browser Anda (localStorage). Cocok di-host di **GitHub Pages**
atau dibuka langsung dari file.

## File

| File | Isi |
|---|---|
| `index.html` | Kerangka halaman (memuat CSS + JS) |
| `style.css` | Semua gaya: dashboard (ungu gelap + emas) + 6 tema undangan + print |
| `app.js` | Semua logika: CRUD undangan, daftar tamu, tautan hash, WhatsApp, RSVP, countdown |
| `README.md` | Dokumen ini |

## Cara memakai

### 1. Membuka tools-nya
- **Lokal:** klik ganda `index.html` (jalan dari `file://`).
- **Online:** upload semua file ke repo GitHub, aktifkan GitHub Pages
  (Settings → Pages → Deploy from a branch → `main` → `/ (root)`),
  lalu buka `https://<username>.github.io/<nama-repo>/`.

### 2. Membuat undangan
1. Klik **+ Buat Undangan Baru**.
2. Pilih tema, isi nama mempelai + orang tua, quote, jadwal akad & resepsi
   (tanggal, jam, tempat, tautan Google Maps), foto sampul (URL),
   galeri (maks 6 URL, satu per baris), musik (URL MP3, opsional),
   amplop digital (nomor DANA + rekening bank), dan love story (opsional).
3. Isi **Nomor WhatsApp Anda** — ke sinilah RSVP tamu dikirim.
4. Preview tampilan tamu muncul otomatis di samping form.
5. Klik **Simpan Undangan**.

### 3. Mengirim ke pembeli / tamu
- **Salin Tautan Undangan** — tautan berisi seluruh data undangan di dalam
  hash URL (`#/u/<data>`). Tamu membukanya tanpa login, tanpa akun apa pun.
  Data undangan ikut di dalam tautan itu sendiri.
- **Tautan per tamu** — di daftar tamu, klik **Salin Tautan** untuk tautan
  dengan sapaan personal (`?to=Nama Tamu` → "Kepada Yth. Nama Tamu").
- **Kirim ke WhatsApp** (per tamu) — membuka `wa.me/<nomor>` dengan teks
  undangan lengkap + tautan personal. Nomor Indonesia dinormalisasi otomatis
  ke kode `62` (08xx → 628xx).
- **Kirim ke WhatsApp — Isi Undangan Utuh** — membuka WhatsApp dengan teks
  undangan lengkap; Anda tinggal memilih kontak penerima.
- **Salin Teks Undangan** — menyalin teks undangan lengkap (siap tempel di WA).

### 4. PDF
- **Unduh PDF** — membuka dialog print browser; pilih **"Save as PDF"**.
- **Kirim PDF Undangan ke WhatsApp** — alur yang sama (print → save as PDF),
  lalu bagikan file PDF-nya ke WhatsApp dari galeri/file Anda.
  Browser tidak bisa melampirkan file langsung ke WhatsApp, jadi langkah
  simpan-dulu-bagikan-kemudian memang diperlukan.

### 5. RSVP tamu
Tamu mengetuk **Hadir / Tidak Hadir** (+ jumlah tamu) di undangan, lalu
**Kirim Konfirmasi via WhatsApp** — WhatsApp terbuka dengan pesan terisi
ke nomor pemilik undangan. **Tidak ada database**: jawaban RSVP masuk
sebagai chat WhatsApp, bukan tersimpan di server.

## 6 tema

1. **Minimalis Modern** — putih bersih, garis tipis.
2. **Floral Watercolor** — pink lembut, kartu membulat.
3. **Adat Jawa** — marun + emas, motif batik (CSS).
4. **Islami / Syar'i** — hijau zamrud + emas.
5. **Adat Sunda** — teal + emas.
6. **Dark Luxury / Emas** — ungu gelap + emas (tema brand).

## Yang TIDAK bisa dilakukan versi statis ini

- Login banyak pengguna / akun reseller.
- Sistem kredit, pembayaran, atau potongan otomatis.
- RSVP tersimpan di database (RSVP di sini lewat WhatsApp).
- QR check-in hari-H.
- Foto yang diunggah dari HP: foto memakai **URL gambar** (tautan langsung
  `.jpg`/`.png`). Untuk foto pribadi, unggah dulu ke hosting gambar atau
  Google Drive (jadikan tautan publik), lalu tempel URL-nya.

## Catatan privasi

- Data undangan hanya ada di browser yang membuat (localStorage key
  `toolsUndangan.v1`). Buka di browser/perangkat lain = daftar kosong,
  kecuali memakai tautan undangan (`#/u/...`) yang membawa datanya sendiri.
- Tautan undangan berisi seluruh data undangan dalam bentuk ter-encode
  (bukan terenkripsi). Jangan memasukkan data sangat sensitif.
- Undangan demo "Andini & Rizky" (fiktif) sudah tersedia sebagai contoh —
  hapus bila tidak diperlukan.

## Verifikasi (untuk pengembang)

```bash
node --check app.js
node test-roundtrip.mjs   # uji encode → decode dari hash link
```

`test-roundtrip.mjs` mengekstrak blok fungsi murni di `app.js`
(di antara penanda `__PURE_START__` / `__PURE_END__`) lalu menguji:
encode → decode satu undangan contoh menghasilkan data yang sama,
normalisasi nomor WA Indonesia, dan pembuatan teks undangan.
