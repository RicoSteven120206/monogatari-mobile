# Monogatari — Panduan deployment (v8)

Dokumen ini menjelaskan cara menerbitkan Monogatari sampai bisa **diakses orang lain**.
Semua perintah dijalankan di PowerShell, di folder `D:\Monogatari\monogatari-mobile`.

## 0. Apa saja yang bisa diterbitkan sekarang

| Target | Siap sekarang? | Hasil akhirnya | Perintah utama |
|---|---|---|---|
| **A. Web demo (PWA)** | ✅ ya (tanpa server) | link `https://…` yang bisa dipasang di HP/laptop | `npm run build:web` |
| **B. Web uji coba** (user testing 8 langkah) | ✅ ya (tanpa server) | link `https://…` khusus peserta uji coba | `npm run build:web:test` |
| **C. APK uji coba** (Android) | ✅ ya | link unduh APK "Monogatari Uji" | `npm run build:usertest` |
| **D. APK demo** (Android) | ✅ ya | link unduh APK "Monogatari Demo" | `npm run build:demo` |
| **E. Produksi** (Play Store + web produksi, akun, bayar) | ⏳ menunggu backend Paket 4 | aplikasi publik di Play Store | `npm run build:prod` |

Ketiga varian Android (Uji, Demo, asli) punya package id berbeda, jadi bisa terpasang bersamaan di satu HP:
`id.jpengu.monogatari.uji`, `id.jpengu.monogatari.demo`, `id.jpengu.monogatari`.

## 1. Persiapan (sekali saja)

1. **Node.js LTS** sudah terpasang (`node -v` → v20 atau lebih baru).
2. Pasang dependensi dan pastikan tidak ada error:
   ```powershell
   npm install
   npx tsc --noEmit
   npx expo-doctor
   ```
3. Buat `.env` dan `.env.web` dari contoh (isi default = mode demo tanpa server):
   ```powershell
   Copy-Item .env.example .env
   Copy-Item .env.web.example .env.web
   ```
4. (Disarankan) simpan kode di GitHub:
   ```powershell
   git init
   git add .
   git commit -m "Monogatari v8"
   git branch -M main
   git remote add origin https://github.com/<username>/monogatari-mobile.git
   git push -u origin main
   ```
   `.env` dan `.env.web` tidak ikut ter-push (sudah ada di `.gitignore`).

## 2. Web (A & B) — paling cepat bisa diakses

### 2a. Build dan coba di komputer

```powershell
npm run build:web          # web demo        → folder dist/
# atau
npm run build:web:test     # web uji coba    → folder dist/ (nama "Monogatari · Uji coba")

npm run preview:web        # buka http://localhost:4173
```

Setiap build menimpa folder `dist/`. Build dan unggah satu per satu kalau kamu menerbitkan keduanya.

### 2b. Pilihan 1 — Netlify (tanpa perintah, drag & drop)

1. Daftar / masuk di netlify.com.
2. Klik **Add new project** (di akun lama tertulis *Add new site*) → **Deploy manually**, lalu seret folder `dist/` ke halaman itu.
3. Dalam beberapa detik kamu dapat link `https://<nama-acak>.netlify.app`.
   Ganti namanya lewat menu konfigurasi proyek → **Change project name** (atau *Change site name*), misalnya `monogatari-demo`.
4. Untuk web uji coba: jalankan `npm run build:web:test`, lalu buat **site kedua**
   (proyek baru, misalnya `monogatari-uji`) dan seret folder `dist/` yang baru.
5. Saat ada versi baru: build lagi → buka proyek itu → tab **Deploys** → seret folder `dist/` ke sana.

File `_redirects` dan `_headers` sudah ikut di `dist/`, jadi reload di halaman mana pun tetap jalan,
dan service worker selalu mengambil versi terbaru.

### 2c. Pilihan 2 — Vercel (lewat perintah)

```powershell
npm i -g vercel
vercel login
npm run deploy:web          # = build:web + vercel deploy dist --prod
npm run deploy:web:test     # = build:web:test + vercel deploy dist --prod
```

Saat pertama kali, Vercel bertanya *"Set up and deploy?"* → **Y**, lalu *"Link to existing project?"*:
- Deploy pertama: jawab **N** dan beri nama proyek (`monogatari-demo` atau `monogatari-uji`).
- Deploy berikutnya: jawab **Y** dan pilih proyek yang sama. Folder `dist/` dibuat ulang setiap build,
  jadi pertanyaan ini bisa muncul lagi.

Hasilnya `https://monogatari-demo.vercel.app` atau `https://monogatari-uji.vercel.app`.

### 2d. Domain sendiri (opsional)

Di Netlify/Vercel: **Domains → Add domain**, misalnya `app.domain-kamu.id` dan `uji.domain-kamu.id`.
Ikuti instruksi DNS (CNAME) di penyedia domain. HTTPS dipasang otomatis.
Web demo dan web uji coba **harus beda alamat** supaya data browser dan service worker tidak tercampur.

### 2e. Cek setelah online

- Buka link di Chrome HP → muncul tawaran **Pasang di layar utama**. Di mode uji coba, tawaran ini muncul setelah langkah 8.
- Aktifkan mode pesawat → buka lagi dari ikon → aplikasi tetap terbuka.
- Di laptop (≥ 1024 px) tampil sidebar kiri dan layout dua kolom.

## 3. Android APK (C & D) lewat EAS

### 3a. Sekali saja

```powershell
npm i -g eas-cli
eas login                  # akun expo.dev
eas init                   # membuat proyek di expo.dev dan menulis projectId
```

Kalau `eas init` tidak bisa menulis otomatis (karena ada `app.config.ts`), salin `projectId`
yang ditampilkan ke `app.json`:

```json
"extra": { "eas": { "projectId": "ISI-DARI-EAS-INIT" } }
```

Lalu isi variabel di **expo.dev → proyek → Environment variables**:

| Environment | Variabel |
|---|---|
| `preview` (APK demo) | `EXPO_PUBLIC_DEMO=true`, `EXPO_PUBLIC_OFFLINE_ONLY=true`, `EXPO_PUBLIC_AUDIO_ENGINE=device` |
| `production` (Play Store) | `EXPO_PUBLIC_DEMO=false`, `EXPO_PUBLIC_OFFLINE_ONLY=false`, `EXPO_PUBLIC_API_URL=https://<domain-admin>/api`, `EXPO_PUBLIC_AUDIO_ENGINE=device` |

**Jangan** menambahkan `EXPO_PUBLIC_USER_TEST` di expo.dev. Nilainya untuk APK uji coba
sudah ditulis langsung di profil `usertest` di `eas.json`.

### 3b. Build APK

```powershell
npm run build:usertest     # APK "Monogatari Uji"  (mode uji coba, tanpa server)
npm run build:demo         # APK "Monogatari Demo" (semua fitur demo)
```

- Build berjalan di server Expo (±10–20 menit). Saat pertama kali, jawab **Yes** untuk membuat keystore Android.
- Setelah selesai, terminal dan halaman expo.dev menampilkan **link + QR code**. Kirim link itu ke peserta:
  buka di HP → unduh → izinkan "Instal dari sumber tidak dikenal" → pasang.

### 3c. Memperbarui APK tanpa build ulang (OTA)

Perubahan yang hanya menyentuh JavaScript/TypeScript (tampilan, teks, logika) bisa dikirim tanpa APK baru:

```powershell
npm run update:demo        # ke APK demo (channel "demo")
```

Untuk APK uji coba, build ulang saja (`npm run build:usertest`). Dengan begitu mode uji coba pasti
tetap aktif di APK-nya. Kalau ada perubahan paket native (menambah library baru), semua varian perlu build ulang.

## 4. Produksi (E) — setelah backend siap

Urutan saat backend (web admin Next.js + Paket 4) sudah di-deploy dengan `https`:

1. Backend: izinkan CORS untuk domain web, aktifkan aturan 1 akun = 1 perangkat, kuota simulasi di server, dan pembayaran.
2. Web produksi: di `.env.web` pakai blok **PRODUKSI** → `npm run build:web` → unggah ke `app.domain-kamu.id`.
3. Android produksi:
   ```powershell
   npm run build:prod                      # .aab untuk Play Store
   eas submit --platform android --profile production
   ```
   Siapkan akun Google Play Console (biaya sekali daftar), ikon `store-assets/play-icon-512.png`,
   feature graphic `store-assets/feature-graphic-1024x500.png`, screenshot, kebijakan privasi, dan isian Data safety.
   Rilis pertama masuk **Internal testing** (draft), baru lanjut ke Production.

## 5. Ringkasan perintah

```powershell
# Web
npm run build:web         ; npm run preview:web      # web demo, coba lokal
npm run build:web:test    ; npm run preview:web      # web uji coba, coba lokal
npm run deploy:web                                   # web demo   → Vercel
npm run deploy:web:test                              # web uji coba → Vercel

# Android
npm run build:usertest                               # APK uji coba
npm run build:demo                                   # APK demo
npm run update:demo                                  # OTA ke APK demo
npm run build:prod                                   # Play Store (setelah backend siap)
```