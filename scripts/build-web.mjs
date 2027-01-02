// BUILD VERSI WEB (PWA) MONOGATARI
//
// Pemakaian:
//   npm run build:web            → pakai nilai dari .env.web (kalau ada), lalu .env
//   npm run build:web:demo       → WEB DEMO: DEMO=true, USER_TEST=false, OFFLINE_ONLY=true (progres asli + alat demo)
//   npm run build:web -- --skip-export  → hanya membuat ulang sw.js dari folder dist yang sudah ada
//   npm run build:web:test       → v8 · Paket C: MODE UJI COBA (EXPO_PUBLIC_USER_TEST=true, tanpa server,
//                                  tanpa DEMO) + pintasan manifest "Lanjutkan uji coba" saja
//
// Langkah:
//   1. Membaca .env.web (khusus web, tidak ikut ke build Android/EAS) ke process.env.
//      Expo tidak menimpa variabel yang sudah ada di process.env, jadi nilai .env.web menang atas .env.
//   2. Menjalankan `expo export --platform web` → folder dist/.
//   3. Membuat dist/sw.js dari web/sw.template.js + daftar file yang di-cache (precache).
//   4. Mengaktifkan pendaftaran service worker di dist/index.html, menyalin 404.html.
//   5. Menampilkan ringkasan + peringatan konfigurasi (mis. API http:// di situs https://).

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const args = new Set(process.argv.slice(2));

// ---------- 1. ENV ----------
function loadEnvFile(file) {
  const path = join(ROOT, file);
  if (!existsSync(path)) return false;
  for (const raw of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq < 1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
  return true;
}

const usedEnvWeb = loadEnvFile('.env.web');
if (args.has('--demo')) {
  // web DEMO: aplikasi lengkap dengan progres asli (bukan data contoh), pita DEMO + ALAT DEMO di Pengaturan,
  // tanpa server. Mode uji coba selalu dimatikan, apa pun isi .env / .env.web.
  process.env.EXPO_PUBLIC_DEMO = 'true';
  process.env.EXPO_PUBLIC_USER_TEST = 'false';
  process.env.EXPO_PUBLIC_OFFLINE_ONLY = 'true';
}
const testMode = args.has('--test');
if (testMode) {
  // mode uji coba selalu offline & tanpa DEMO, apa pun isi .env / .env.web
  process.env.EXPO_PUBLIC_USER_TEST = 'true';
  process.env.EXPO_PUBLIC_OFFLINE_ONLY = 'true';
  process.env.EXPO_PUBLIC_DEMO = 'false';
}

// ---------- 2. EXPORT ----------
if (!args.has('--skip-export')) {
  console.log('\n▶ expo export --platform web …\n');
  // Windows butuh shell untuk menjalankan npx.cmd; perintah ditulis utuh supaya Node 24 tidak memberi DEP0190.
  const opts = { cwd: ROOT, stdio: 'inherit', env: process.env };
  const res =
    process.platform === 'win32'
      ? spawnSync('npx expo export --platform web --output-dir dist --clear', { ...opts, shell: true })
      : spawnSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', 'dist', '--clear'], opts);
  if (res.status !== 0) {
    console.error('\n✖ expo export gagal. Perbaiki error di atas lalu jalankan lagi.');
    process.exit(res.status ?? 1);
  }
}
if (!existsSync(join(DIST, 'index.html'))) {
  console.error('✖ dist/index.html tidak ditemukan. Jalankan tanpa --skip-export.');
  process.exit(1);
}

// ---------- 2b. MANIFEST MODE UJI COBA ----------
// Dikerjakan sebelum service worker dibuat supaya manifest versi uji coba ikut tersimpan offline.
if (testMode) {
  const manifestPath = join(DIST, 'manifest.webmanifest');
  if (existsSync(manifestPath)) {
    const m = JSON.parse(readFileSync(manifestPath, 'utf8'));
    m.name = 'Monogatari · Uji coba';
    m.shortcuts = [
      {
        name: 'Lanjutkan uji coba',
        short_name: 'Uji coba',
        description: 'Buka langkah uji coba yang sedang berjalan',
        url: '/?source=shortcut',
        icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
      },
    ];
    writeFileSync(manifestPath, JSON.stringify(m, null, 2));
  }
}

// ---------- 3. SERVICE WORKER ----------
/** File yang tidak perlu disimpan di HP/laptop pengguna. */
const EXCLUDE = [
  /^sw\.js$/,
  /\.map$/,
  /^metadata\.json$/,
  /^_redirects$/,
  /^_headers$/,
  /^vercel\.json$/,
  /^404\.html$/,
  /^seed\.html$/,
  /^icons\/screenshot-/,
  // Varian font yang tidak dipakai aplikasi (hanya 400–800 tegak)
  /PlusJakartaSans_\d+\w*Italic/,
  /PlusJakartaSans_(200ExtraLight|300Light)\./,
  // Font ikon lain dari @expo/vector-icons yang tidak dipakai (aplikasi hanya memakai Ionicons)
  /vector-icons\/.*\/Fonts\/(?!Ionicons)/,
];

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const files = walk(DIST)
  .map((full) => ({ full, rel: relative(DIST, full).split(sep).join('/') }))
  .filter(({ rel }) => !EXCLUDE.some((re) => re.test(rel)))
  .sort((a, b) => a.rel.localeCompare(b.rel));

const hash = createHash('sha256');
let totalBytes = 0;
for (const f of files) {
  let buf = readFileSync(f.full);
  if (f.rel === 'index.html') {
    // Abaikan penanda versi dari build sebelumnya supaya sidik jari tetap sama jika isi tidak berubah
    buf = Buffer.from(
      buf
        .toString('utf8')
        .replace(/\s*<meta name="monogatari-build"[^>]*>/g, '')
        .replace("swUrl: '/sw.js'", "swUrl: '__SW_URL__'"),
    );
  }
  totalBytes += buf.length;
  hash.update(f.rel);
  hash.update(buf);
}
const version = hash.digest('hex').slice(0, 12);

const urls = files.map(({ rel }) => '/' + rel.split('/').map(encodeURIComponent).join('/'));
const template = readFileSync(join(ROOT, 'web', 'sw.template.js'), 'utf8');
const VERSION_TOKEN = "const VERSION = '__VERSION__';";
const MANIFEST_TOKEN = 'const PRECACHE_URLS = __PRECACHE_MANIFEST__;';
if (!template.includes(VERSION_TOKEN) || !template.includes(MANIFEST_TOKEN)) {
  console.error('✖ Penanda di web/sw.template.js tidak ditemukan.');
  process.exit(1);
}
const sw = template
  .replace(VERSION_TOKEN, `const VERSION = ${JSON.stringify(version)};`)
  .replace(MANIFEST_TOKEN, `const PRECACHE_URLS = ${JSON.stringify(urls, null, 2)};`);
writeFileSync(join(DIST, 'sw.js'), sw);

// ---------- 4. INDEX.HTML ----------
const indexPath = join(DIST, 'index.html');
let html = readFileSync(indexPath, 'utf8');
if (html.includes("'__SW_URL__'")) {
  html = html.replace("'__SW_URL__'", "'/sw.js'");
} else if (!html.includes("swUrl: '/sw.js'")) {
  console.warn('⚠ Penanda __SW_URL__ tidak ada di dist/index.html. Pastikan public/index.html versi PWA sudah dipasang.');
}
html = html.replace(/\s*<meta name="monogatari-build"[^>]*>/g, '');
html = html.replace('</head>', `  <meta name="monogatari-build" content="${version}" />\n  </head>`);
writeFileSync(indexPath, html);
copyFileSync(indexPath, join(DIST, '404.html')); // untuk hosting statis tanpa aturan rewrite

// ---------- 5. RINGKASAN ----------
const env = process.env;
const apiUrl = (env.EXPO_PUBLIC_API_URL ?? '').trim();
const offline = env.EXPO_PUBLIC_OFFLINE_ONLY === 'true' || apiUrl === '';
const warnings = [];
if (!offline && apiUrl.startsWith('http://') && !/\/\/(localhost|127\.0\.0\.1)/.test(apiUrl)) {
  warnings.push('API memakai http://. Situs https:// akan MEMBLOKIR permintaan ini (mixed content). Pakai https:// untuk API.');
}
if (!offline && /\/\/(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(apiUrl)) {
  warnings.push('API memakai IP jaringan lokal. Hanya bisa dibuka dari Wi-Fi yang sama.');
}
if (env.EXPO_PUBLIC_DEMO === 'true')
  warnings.push('Build DEMO (label DEMO + alat demo aktif). Jangan dipakai untuk situs publik/produksi.');
if (!offline) warnings.push('Pastikan backend mengizinkan CORS untuk domain web ini (Access-Control-Allow-Origin).');

const mb = (n) => (n / 1024 / 1024).toFixed(2);
console.log('\n✔ Build web PWA selesai');
console.log(`  Folder       : dist/`);
console.log(`  Versi SW     : ${version}`);
console.log(`  Precache     : ${urls.length} file · ${mb(totalBytes)} MB`);
console.log(`  Env          : ${usedEnvWeb ? '.env.web + .env' : '.env'}`);
console.log(`  Mode         : ${offline ? 'OFFLINE (tanpa server)' : `ONLINE → ${apiUrl}`}`);
console.log(`  Demo         : ${env.EXPO_PUBLIC_DEMO === 'true' ? 'ya' : 'tidak'}`);
console.log(`  Uji coba     : ${env.EXPO_PUBLIC_USER_TEST === 'true' ? 'YA (8 langkah, satu pertemuan)' : 'tidak'}`);
console.log(`  Suara        : ${env.EXPO_PUBLIC_AUDIO_ENGINE || 'device'}`);
for (const w of warnings) console.log(`  ⚠ ${w}`);
console.log('\n  Coba di komputer : npm run preview:web   → buka http://localhost:4173');
console.log('  Unggah           : isi folder dist/ ke Vercel / Netlify / Firebase Hosting / server Nginx\n');