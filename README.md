# SaveTok

Downloader TikTok tanpa watermark (tikwm.com) dengan tema sunset, bulan sabit, dan lautan.

## Struktur
```
savetok/
├── server.js          # server, proxy tikwm, akun, API key
├── package.json
├── data/
│   ├── presets.json   # daftar preset buatan lu (Luxe)
│   └── db.json        # dibuat otomatis (akun & kunci)
├── public/
│   ├── index.html
│   ├── style.css
│   ├── app.js         # semua halaman & fitur
│   ├── icon.svg
│   └── presets/       # taruh file XML di sini
└── README.md
```

## Jalankan
Butuh Node.js 18 ke atas, tanpa `npm install`.
```bash
cd savetok
npm start
```
Buka http://localhost:3000

## Fitur
- Download MP4 no watermark (1080p `hdplay`, 720p `play`) dan MP3
- Batch, Auto Download ON/OFF, Artefak (unduh ulang)
- Luxe: list preset dari `presets.json` + hasil pencarian TikTok
- Masuk/Daftar, banner profil, API key
- Dark/Light, Indonesia/English, Bantuan, Tentang

## Tambah preset (Luxe)
Taruh XML di `public/presets/`, lalu isi `data/presets.json`:
```json
[{"name":"Nama preset","by":"kreator","xml":"presets/file.xml","link":"https://alight.link/xxxx"}]
```
Hasil dari TikTok cuma punya tombol XML/Preset kalau link-nya ada di caption. Selain itu, buka videonya dan cek bio/komentar.

## API Downloader
Buat kunci di Setelan > Developer (harus login, maks 5).
```bash
curl -H "x-api-key: stk_xxx" \
 "http://localhost:3000/api/v1/download?url=https://www.tiktok.com/@user/video/123"
```
Balasan: `title, author, cover, sd, hd, mp3`.

## Catatan
- tikwm gratis dibatasi sekitar 1 request/detik, jadi server pakai antrean.
- Kalau di-online-kan, wajib HTTPS (biar login aman dan tombol Tempel jalan).
- Jangan upload `data/db.json` ke GitHub.
- Artefak menyimpan link, bukan file. Kalau videonya dihapus dari TikTok, nggak bisa diunduh ulang.
- Untuk publik, tambahkan pembatas percobaan login.
