// BAGIAN BERSAMA untuk script pembuat audio (google-chirp3.mjs & voicevox.mjs).
// Hasil disimpan di  public/audio/<engine>/  lalu disajikan Fastify di  /api/audio/<engine>/
//   public/audio/google/manifest.json
//   public/audio/google/3f2a9c1b0d4e5f67.mp3
// Nama file = 16 huruf pertama SHA-1 dari teks yang dinormalkan, jadi teks yang sama
// selalu menghasilkan nama file yang sama (aman dijalankan berulang kali).
// v5.4: manifest punya "rev" yang naik setiap audio dibuat ulang (--force / suara berubah).
//       Aplikasi menghapus cache audio lama di HP jika "rev" berubah.

import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const AUDIO_ROOT = path.resolve(process.cwd(), 'public', 'audio');

/** HARUS sama dengan normalJa() di aplikasi (src/lib/audioManifest.ts). */
export function normalizeJa(text) {
  return String(text).replace(/[\s\u3000]+/g, '');
}

export function fileNameFor(text, ext) {
  const hash = createHash('sha1').update(normalizeJa(text), 'utf8').digest('hex').slice(0, 16);
  return `${hash}.${ext}`;
}

/** Argumen baris perintah: --force, --texts=path, --list */
export function parseArgs(argv = process.argv.slice(2)) {
  const out = { force: false, list: false, texts: path.join('scripts', 'tts', 'texts.json') };
  for (const a of argv) {
    if (a === '--force') out.force = true;
    else if (a === '--list') out.list = true;
    else if (a.startsWith('--texts=')) out.texts = a.slice('--texts='.length);
  }
  return out;
}

/** Baca semua teks dari file JSON (array, atau objek berisi beberapa array). Duplikat dibuang. */
export async function readTexts(file) {
  const raw = JSON.parse(await readFile(path.resolve(process.cwd(), file), 'utf8'));
  const all = [];
  const walk = (v) => {
    if (typeof v === 'string') all.push(v);
    else if (Array.isArray(v)) v.forEach(walk);
  };
  if (Array.isArray(raw)) walk(raw);
  else for (const [k, v] of Object.entries(raw)) if (!k.startsWith('_')) walk(v);

  const seen = new Set();
  return all
    .map((t) => t.trim())
    .filter((t) => {
      const key = normalizeJa(t);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

// Contoh mengambil teks langsung dari database (Prisma) — ganti readTexts() jika mau:
//   import { PrismaClient } from '@prisma/client';
//   const prisma = new PrismaClient();
//   const words = await prisma.word.findMany({ select: { kana: true } });
//   const texts = words.map((w) => w.kana);

async function loadManifest(dir, engine) {
  try {
    return JSON.parse(await readFile(path.join(dir, 'manifest.json'), 'utf8'));
  } catch {
    return { engine, voice: '', credit: null, rev: 0, updatedAt: null, items: {} };
  }
}

/**
 * Buat audio untuk semua teks.
 * @param {object} o
 * @param {'google'|'voicevox'} o.engine
 * @param {string} o.ext            ekstensi file: mp3 / wav
 * @param {string} o.voice          nama suara (dicatat di manifest)
 * @param {string|null} o.credit    kredit wajib (VOICEVOX), null untuk Google
 * @param {(text: string) => Promise<Buffer>} o.synth
 * @param {string[]} o.texts
 * @param {boolean} [o.force]       true = buat ulang walau file sudah ada
 * @param {number} [o.concurrency]  jumlah permintaan bersamaan
 */
export async function generateAll({ engine, ext, voice, credit, synth, texts, force = false, concurrency = 2 }) {
  const dir = path.join(AUDIO_ROOT, engine);
  await mkdir(dir, { recursive: true });
  const manifest = await loadManifest(dir, engine);
  if (manifest.voice && manifest.voice !== voice) {
    console.log(`Suara berubah (${manifest.voice} → ${voice}): semua audio dibuat ulang.`);
    force = true;
  }

  const todo = texts.filter((t) => force || !manifest.items[normalizeJa(t)]);
  console.log(`[${engine}] ${texts.length} teks, ${todo.length} perlu dibuat → ${dir}`);

  let done = 0;
  let failed = 0;
  const queue = [...todo];

  /** @param {string} text */
  const runOne = async (text) => {
    const name = fileNameFor(text, ext);
    try {
      const buf = await synth(text);
      await writeFile(path.join(dir, name), buf);
      manifest.items[normalizeJa(text)] = name;
      done++;
      console.log(`  ✓ ${text}  →  ${name} (${Math.round(buf.length / 1024)} KB)`);
      return true;
    } catch (e) {
      failed++;
      console.error(`  ✗ ${text}: ${e instanceof Error ? e.message : e}`);
      return false;
    }
  };

  // Teks pertama dicoba sendirian: jika gagal, biasanya kunci/koneksi yang salah → berhenti.
  if (queue.length && !(await runOne(queue.shift()))) {
    console.error('Berhenti: teks pertama gagal. Periksa kunci/koneksi lalu jalankan lagi.');
    queue.length = 0;
  }
  const worker = async () => {
    while (queue.length) await runOne(queue.shift());
  };
  await Promise.all(Array.from({ length: Math.max(1, concurrency) }, worker));

  manifest.engine = engine;
  // Ganti suara gagal total → simpan suara lama, supaya run berikutnya membuat ulang lagi.
  if (!force || done > 0 || !manifest.voice) {
    manifest.voice = voice;
    manifest.credit = credit;
  }
  // Dibuat ulang (--force / suara berubah) dan ada yang berhasil → naikkan rev supaya cache HP dibuang.
  manifest.rev = (Number(manifest.rev) || 0) + (force && done > 0 ? 1 : 0);
  manifest.updatedAt = new Date().toISOString();
  await writeFile(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');

  console.log(`Selesai: ${done} dibuat, ${failed} gagal, total ${Object.keys(manifest.items).length} audio di manifest.`);
  if (failed) process.exitCode = 1;
}