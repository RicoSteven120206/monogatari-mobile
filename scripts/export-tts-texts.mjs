// EKSPOR TEKS UNTUK AUDIO (TTS) — v5.4
// Mengumpulkan SEMUA teks Jepang yang dibacakan aplikasi (speakJa) dari konten bawaan:
//   huruf, kosakata, contoh pertemuan, kalimat cerita, kata di cerita, kalimat alternatif,
//   dan soal dengar simulasi. Hasilnya ditulis ke texts.json milik backend, lalu backend
//   membuat audionya dengan  npm run tts:google  atau  npm run tts:voicevox.
//
// Jalankan dari folder mobile (D:\Monogatari\monogatari-mobile):
//   npx tsx scripts/export-tts-texts.mjs
//   npx tsx scripts/export-tts-texts.mjs ..\monogatari-backend\scripts\tts\texts.json
// (bawaan: ../monogatari-backend/scripts/tts/texts.json)
//
// Isi kelompok "tambahan" di texts.json TIDAK ditimpa — taruh teks manual di sana.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { BUNDLED_CONTENT } from '../src/data/content.ts';
import { guideFor } from '../src/data/storyGuides.ts';

const out = path.resolve(process.argv[2] ?? path.join('..', 'monogatari-backend', 'scripts', 'tts', 'texts.json'));

const JP = /[\u3040-\u30ff\u3400-\u9fff\uff66-\uff9f]/;
const isJp = (t) => typeof t === 'string' && JP.test(t);
const clean = (t) => String(t).trim();

/** Kelompok teks; duplikat antar kelompok dibuang (yang pertama menang). */
const seen = new Set();
const groups = {};
function add(group, text) {
  if (!isJp(text)) return;
  const t = clean(text);
  const key = t.replace(/[\s\u3000]+/g, '');
  if (!key || seen.has(key)) return;
  seen.add(key);
  (groups[group] ??= []).push(t);
}

const c = BUNDLED_CONTENT;
const readingOf = (tok) => tok.furigana ?? tok.text;
const lineText = (line) => line.tokens.map((t) => t.text).join('');

// 1. Huruf & kanji (layar Huruf, sesi materi, latihan)
for (const k of Object.values(c.kana)) add('kana', k.char);

// 2. Kosakata (flashcard & Kosakata membaca tulisan kana)
for (const w of Object.values(c.words)) add('kata', w.kana);

// 3. Contoh kalimat pertemuan
for (const m of c.meetings) if (m.example) add('contoh', m.example.text);

// 4. Cerita: kalimat utuh, kata per kata, kalimat alternatif
for (const s of c.stories) {
  s.lines.forEach((line, i) => {
    add('cerita', lineText(line));
    for (const tok of line.tokens) add('token', readingOf(tok));
    for (const alt of guideFor(s, i)?.alternatives ?? []) add('alternatif', alt.text);
  });
}

// 5. Soal dengar simulasi
for (const set of c.questionSets) for (const q of set.questions) add('soal', q.audioText);

// Gabungkan dengan file lama: "tambahan" (teks manual) dipertahankan.
let old = {};
if (existsSync(out)) {
  try {
    old = JSON.parse(readFileSync(out, 'utf8'));
  } catch {
    console.warn(`Peringatan: ${out} bukan JSON yang valid, akan ditimpa.`);
  }
}
const extra = (Array.isArray(old.tambahan) ? old.tambahan : []).filter((t) => {
  const key = clean(t).replace(/[\s\u3000]+/g, '');
  if (!isJp(t) || seen.has(key)) return false;
  seen.add(key);
  return true;
});

const result = {
  _catatan:
    'Dibuat otomatis oleh monogatari-mobile/scripts/export-tts-texts.mjs dari konten aplikasi. ' +
    'Teks manual taruh di "tambahan" (tidak ditimpa). Lalu jalankan npm run tts:google / tts:voicevox.',
  _dibuat: new Date().toISOString(),
  ...groups,
  tambahan: extra,
};

mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(result, null, 2) + '\n', 'utf8');

const total = Object.values(groups).reduce((n, g) => n + g.length, 0) + extra.length;
console.log(`✓ ${total} teks ditulis ke ${out}`);
for (const [g, list] of Object.entries({ ...groups, tambahan: extra })) console.log(`   ${g.padEnd(11)} ${list.length}`);