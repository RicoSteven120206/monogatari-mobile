// SERVER PRATINJAU UNTUK HASIL BUILD WEB (dist/) — tanpa library tambahan.
//   npm run preview:web          → http://localhost:4173
//   npm run preview:web -- 5000  → port lain
//
// Meniru hosting asli: file yang ada dikirim apa adanya, alamat lain (/tes, /simulasi, …)
// dijawab dengan index.html. Service worker berjalan di localhost walau tanpa https,
// jadi fitur PWA (pasang aplikasi, offline) bisa dicoba di Chrome komputer.
// Untuk mencoba dari HP di Wi-Fi yang sama, gunakan alamat "Jaringan" yang ditampilkan;
// tetapi service worker & tombol pasang HANYA aktif lewat https (atau localhost).

import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const PORT = Number(process.argv[2]) || 4173;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
};

if (!existsSync(join(ROOT, 'index.html'))) {
  console.error('✖ Folder dist/ belum ada. Jalankan dulu: npm run build:web');
  process.exit(1);
}

function cacheHeader(urlPath) {
  if (urlPath === '/sw.js' || urlPath.endsWith('.html') || urlPath === '/manifest.webmanifest') return 'no-cache';
  if (urlPath.startsWith('/_expo/static/') || urlPath.startsWith('/assets/')) return 'public, max-age=31536000, immutable';
  return 'public, max-age=3600';
}

createServer((req, res) => {
  let urlPath = decodeURIComponent((req.url ?? '/').split('?')[0]);
  if (urlPath.endsWith('/')) urlPath += 'index.html';
  const safe = normalize(urlPath).replace(/^(\.\.[/\\])+/, '');
  let file = join(ROOT, safe);
  if (!file.startsWith(ROOT) || !existsSync(file) || statSync(file).isDirectory()) {
    file = join(ROOT, 'index.html');
    urlPath = '/index.html';
  }
  res.writeHead(200, {
    'Content-Type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
    'Cache-Control': cacheHeader(urlPath),
    ...(urlPath === '/sw.js' ? { 'Service-Worker-Allowed': '/' } : null),
  });
  createReadStream(file).pipe(res);
}).listen(PORT, () => {
  console.log(`\n▶ Monogatari web (dist/) berjalan`);
  console.log(`  Lokal    : http://localhost:${PORT}`);
  for (const list of Object.values(networkInterfaces())) {
    for (const net of list ?? []) {
      if (net.family === 'IPv4' && !net.internal) console.log(`  Jaringan : http://${net.address}:${PORT}  (tanpa fitur PWA, karena bukan https)`);
    }
  }
  console.log('  Tekan Ctrl+C untuk berhenti.\n');
});