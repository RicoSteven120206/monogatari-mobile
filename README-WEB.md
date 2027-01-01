# Monogatari Web (PWA) — untuk pengguna

Versi web memakai **kode yang sama** dengan aplikasi Android (Expo Router + React Native Web),
jadi aturan belajar, flashcard, simulasi, harga, dan tampilan selalu sama di HP dan di browser.
Yang ditambahkan khusus web:

| Fitur | File |
|---|---|
| Manifest (nama, ikon, warna, shortcut, screenshot) | `public/manifest.webmanifest`, `public/icons/*` |
| Template HTML (meta PWA, tampilan desktop, layar muat) | `public/index.html` |
| Service worker (offline, cache, pembaruan) | `web/sw.template.js` → `dist/sw.js` |
| Build + pratinjau | `scripts/build-web.mjs`, `scripts/preview-web.mjs` |
| Status PWA di aplikasi (pasang, update, offline) | `src/services/pwa.ts` |
| Banner versi baru, pil offline, tawaran pasang, peringatan tutup tab saat simulasi | `src/components/organisms/PwaLayer.tsx` |
| Sheet/kartu "Pasang di layar utama" (Android, iPhone, komputer) | `src/components/organisms/InstallAppSheet.tsx` |
| Hosting (header cache & rewrite) | `public/vercel.json`, `public/_headers`, `public/_redirects` |

## 1. Menjalankan saat development

```powershell
npx expo start --web
```

Service worker **tidak aktif** saat development (supaya tidak menyimpan file lama).
Fitur PWA hanya aktif pada hasil build.

## 2. Env khusus web

```powershell
Copy-Item .env.web.example .env.web
```

Isi `.env.web` (tidak ikut ke git, tidak memengaruhi build Android/EAS):

| Variabel | Web demo | Web produksi |
|---|---|---|
| `EXPO_PUBLIC_API_URL` | kosong | `https://api.domain-kamu.id/api` |
| `EXPO_PUBLIC_OFFLINE_ONLY` | `true` | `false` |
| `EXPO_PUBLIC_DEMO` | `true` | `false` |
| `EXPO_PUBLIC_AUDIO_ENGINE` | `device` | `device` |

Situs PWA wajib `https`, jadi API juga wajib `https` (alamat `http://` diblokir browser),
dan backend harus mengizinkan CORS untuk domain web.

## 3. Build & coba di komputer

```powershell
npm run build:web        # hasil di folder dist/
npm run preview:web      # buka http://localhost:4173 di Chrome
```

Cek di Chrome → DevTools (F12) → tab **Application**:
- **Manifest**: tidak ada error, ikon tampil.
- **Service workers**: status *activated and is running*.
- Centang **Offline** di tab Network → muat ulang → aplikasi tetap terbuka.
- Ikon **Instal** muncul di kolom alamat.

## 4. Unggah (pilih salah satu)

**Vercel** (paling mudah):
```powershell
npm i -g vercel
npm run build:web
vercel deploy dist --prod
```
`dist/vercel.json` sudah berisi rewrite SPA + header cache.

**Netlify / Cloudflare Pages**: unggah folder `dist/` (atau set *build command* `npm run build:web`,
*publish directory* `dist`). `_redirects` dan `_headers` sudah ikut.

**Nginx (VPS sendiri)**:
```nginx
server {
  listen 443 ssl http2;
  server_name app.domain-kamu.id;
  root /var/www/monogatari/dist;

  location = /sw.js               { add_header Cache-Control "no-cache"; add_header Service-Worker-Allowed "/"; }
  location = /index.html          { add_header Cache-Control "no-cache"; }
  location = /manifest.webmanifest { default_type application/manifest+json; add_header Cache-Control "no-cache"; }
  location /_expo/static/         { add_header Cache-Control "public, max-age=31536000, immutable"; }
  location /assets/               { add_header Cache-Control "public, max-age=31536000, immutable"; }
  location /                      { try_files $uri /index.html; }
}
```

## 5. Memasang di HP

- **Android (Chrome / Samsung Internet / Edge)**: buka situs → banner "Pasang di layar utama"
  (mulai kunjungan ke-2) atau Profil → Aplikasi → **Pasang**.
- **iPhone / iPad (Safari)**: Bagikan → **Tambah ke Layar Utama** → Tambah. Langkahnya juga
  ditampilkan di aplikasi.
- **Komputer (Chrome / Edge)**: ikon Instal di kolom alamat, atau Profil → Pasang.

## 6. Cara kerja pembaruan

Setiap `npm run build:web` membuat sidik jari versi baru di `sw.js`. Pengguna yang sedang membuka
web akan melihat banner **"Versi baru siap → Muat ulang"** (tidak muncul saat latihan, flashcard,
atau simulasi). Data belajar tidak hilang karena tersimpan di penyimpanan browser.

## 7. Mode uji coba (user testing)

Versi khusus untuk sesi uji coba ±15 menit dengan peserta. Tanpa server, tanpa akun.

```powershell
npm run build:web:test          # hasil di folder dist/ (nama aplikasi: "Monogatari · Uji coba")
npm run preview:web             # coba di http://localhost:4173
```

Atau saat development: isi `EXPO_PUBLIC_USER_TEST=true` di `.env`, lalu `npx expo start --clear`.

Alur 8 langkah (tampil sebagai chip **UJI n/8** di pojok layar):

1. Pengenalan aplikasi (2 halaman) → 2. Mulai Pertemuan 1 → 3. Materi dasar → 4. Cerita →
5. Latihan → 6. Kartu flashcard pertama (soal yang salah di latihan tampil duluan) →
7. Sesi flashcard (dengan indikator, karena sesi pengenalan) → 8. Layar Selesai (skor, menit, jadwal ulang).

Yang berbeda dari versi biasa:

- Hanya Pertemuan 1 yang terbuka; pertemuan lain bertanda "Terkunci di versi uji coba".
- Tab **Simulasi, Progres, Profil** menampilkan **DATA CONTOH** (hanya-baca). Tombol di sana
  menampilkan pesan "Belum tersedia di versi uji coba".
- Tawaran trial Premium, pita DEMO, alat demo, login, tiket, dan simulasi penuh dimatikan.
- Tawaran "Pasang di layar utama" baru muncul di Beranda setelah langkah 8 selesai
  (juga tersedia di Profil).
- **Ulangi demo** (Beranda setelah selesai, atau Profil) menghapus progres di browser itu
  supaya peserta berikutnya mulai dari langkah 1.
- Unggah ke alamat terpisah (mis. `uji.domain-kamu.id`) supaya tidak tercampur dengan web biasa:
  service worker & data browser dipisah per alamat.

## Catatan

- Data tamu (tanpa akun) tersimpan di browser tersebut saja. Menghapus data situs = progres hilang.
  Masuk akun untuk menyimpan progres di server.
- Aturan 1 akun = 1 perangkat memakai id perangkat yang sama dengan Android (`deviceId`);
  di web, satu browser = satu perangkat. Penegakannya di backend (Paket 4).
- Pembelian Premium/tiket di web tidak boleh memakai Google Play Billing; nanti memakai
  pembayaran web (mis. Midtrans/Xendit) lewat backend.