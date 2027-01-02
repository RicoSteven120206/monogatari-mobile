/* eslint-disable no-restricted-globals */
// SERVICE WORKER MONOGATARI (PWA)
// File ini adalah TEMPLATE. `npm run build:web` (scripts/build-web.mjs) menyalinnya ke dist/sw.js
// sambil mengganti dua penanda:
//   __VERSION__           → sidik jari build (berubah setiap isi build berubah)
//   __PRECACHE_MANIFEST__ → daftar file yang disimpan saat aplikasi dipasang
//
// Strategi:
//   1. Pasang (install): semua file aplikasi (HTML, JS, font, gambar, ikon) disimpan ke cache.
//      Setelah itu aplikasi bisa dibuka tanpa internet.
//   2. Navigasi halaman (mis. /tes, /simulasi?set=…): selalu dijawab dengan index.html dari cache
//      (model "app shell"), karena semua halaman dirender oleh JavaScript yang sama.
//   3. File statis yang sudah di-cache → langsung dari cache (cepat, nama file sudah ber-hash).
//   4. Permintaan ke API server (login, sinkron, pembelian) → SELALU ke jaringan, tidak di-cache.
//   5. File audio → disimpan setelah diputar pertama kali (maks. 300 file), supaya bisa diputar ulang offline.
//   6. Versi baru: service worker baru MENUNGGU sampai pengguna menekan "Muat ulang" di banner aplikasi
//      (pesan SKIP_WAITING), supaya tidak mengganggu pengguna yang sedang mengerjakan soal.

const VERSION = '__VERSION__';
const PRECACHE = `monogatari-precache-${VERSION}`;
const RUNTIME = 'monogatari-runtime-v1';
const AUDIO = 'monogatari-audio-v1';
const AUDIO_MAX_ENTRIES = 300;
const SHELL_URL = '/index.html';

/** @type {string[]} */
const PRECACHE_URLS = __PRECACHE_MANIFEST__;

/** Alamat yang tidak boleh di-cache sama sekali (API & layanan pembayaran). */
const NETWORK_ONLY = [/\/api(\/|$)/i, /\/auth\//i, /\/billing\//i, /\/sync(\/|$)/i];
const AUDIO_EXT = /\.(mp3|m4a|aac|ogg|oga|opus|wav|webm)(\?|$)/i;

// ---------- INSTALL ----------
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(PRECACHE);
      // Dibagi per kelompok kecil supaya satu file gagal tidak menggagalkan semuanya.
      const failed = [];
      const size = 8;
      for (let i = 0; i < PRECACHE_URLS.length; i += size) {
        const chunk = PRECACHE_URLS.slice(i, i + size);
        await Promise.all(
          chunk.map(async (url) => {
            try {
              const res = await fetch(new Request(url, { cache: 'reload' }));
              if (!res.ok) throw new Error(`HTTP ${res.status}`);
              await cache.put(url, res);
            } catch (err) {
              failed.push(url);
            }
          }),
        );
      }
      // Tanpa halaman utama, aplikasi tidak bisa dibuka offline → anggap pemasangan gagal.
      if (failed.includes(SHELL_URL)) throw new Error('index.html gagal di-cache');
      if (failed.length) console.warn('[SW] Sebagian file gagal di-cache:', failed);
    })(),
  );
  // Sengaja TIDAK memanggil skipWaiting di sini (lihat poin 6 di atas).
});

// ---------- ACTIVATE ----------
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([PRECACHE, RUNTIME, AUDIO]);
      const names = await caches.keys();
      await Promise.all(names.filter((n) => n.startsWith('monogatari-') && !keep.has(n)).map((n) => caches.delete(n)));
      if (self.registration.navigationPreload) {
        try {
          await self.registration.navigationPreload.disable();
        } catch {
          // abaikan
        }
      }
      await self.clients.claim();
    })(),
  );
});

// ---------- PESAN DARI APLIKASI ----------
self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (data.type === 'GET_VERSION' && event.ports && event.ports[0]) {
    event.ports[0].postMessage({ version: VERSION });
  } else if (data.type === 'CLEAR_AUDIO') {
    event.waitUntil(caches.delete(AUDIO));
  }
});

// ---------- FETCH ----------
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return; // POST/PUT (login, sinkron) langsung ke jaringan

  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (NETWORK_ONLY.some((re) => re.test(url.pathname))) return;

  // Navigasi halaman → app shell
  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(request));
    return;
  }

  // Audio (server atau file statis) → cache setelah pertama kali diputar
  if (request.destination === 'audio' || AUDIO_EXT.test(url.pathname)) {
    if (request.headers.has('range')) return; // permintaan potongan audio biarkan ke jaringan
    event.respondWith(handleAudio(request));
    return;
  }

  // Hanya file dari domain aplikasi ini yang di-cache
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/sw.js') return;

  event.respondWith(handleStatic(request, url));
});

async function handleNavigation(request) {
  // Halaman .html lain (selain index.html) tetap diambil dari jaringan.
  const path = new URL(request.url).pathname;
  if (/\.html$/i.test(path) && path !== SHELL_URL) {
    try {
      return await fetch(request);
    } catch {
      return offlinePage();
    }
  }
  const cache = await caches.open(PRECACHE);
  const shell = await cache.match(SHELL_URL);
  if (shell) return shell;
  try {
    return await fetch(request);
  } catch {
    return offlinePage();
  }
}

async function handleStatic(request, url) {
  const precache = await caches.open(PRECACHE);
  const hit = await precache.match(url.pathname, { ignoreSearch: true });
  if (hit) return hit;

  const runtime = await caches.open(RUNTIME);
  const cached = await runtime.match(request);
  if (cached) return cached;

  const res = await fetch(request);
  // Simpan file statis baru (mis. potongan JS yang dimuat belakangan) untuk dipakai offline.
  if (res.ok && res.type === 'basic' && /^\/(_expo|assets|icons)\//.test(url.pathname)) {
    runtime.put(request, res.clone());
  }
  return res;
}

async function handleAudio(request) {
  const cache = await caches.open(AUDIO);
  const cached = await cache.match(request, { ignoreVary: true });
  if (cached) return cached;
  const res = await fetch(request);
  if (res.ok || res.type === 'opaque') {
    await cache.put(request, res.clone());
    trimCache(cache, AUDIO_MAX_ENTRIES);
  }
  return res;
}

async function trimCache(cache, max) {
  const keys = await cache.keys();
  if (keys.length <= max) return;
  await Promise.all(keys.slice(0, keys.length - max).map((k) => cache.delete(k)));
}

function offlinePage() {
  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Monogatari · Offline</title>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#FBF3EA;font-family:system-ui,sans-serif;color:#1C2136;text-align:center;padding:24px;box-sizing:border-box}
h1{font-size:20px;margin:16px 0 8px}p{margin:0 0 20px;opacity:.7;line-height:1.5}button{border:0;border-radius:14px;background:#D23B30;color:#fff;font-weight:700;font-size:15px;padding:14px 22px}</style></head>
<body><div><div style="font-size:44px">📶</div><h1>Belum bisa dibuka tanpa internet</h1>
<p>Buka Monogatari sekali saat online supaya aplikasi tersimpan di perangkat ini.<br>Setelah itu kamu bisa belajar walau offline.</p>
<button onclick="location.reload()">Coba lagi</button></div></body></html>`;
  return new Response(html, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}