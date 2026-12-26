// PEMBUAT AUDIO — VOICEVOX (gratis, khusus bahasa Jepang).
// Jalankan dari folder backend:
//   npm run tts:voicevox:list        → tampilkan semua suara + id-nya
//   npm run tts:voicevox             → buat audio dari scripts/tts/texts.json
//   npm run tts:voicevox -- --force  → buat ulang semua
//
// Persiapan (sekali) — pilih salah satu cara menyalakan VOICEVOX ENGINE:
//   a. Install aplikasi VOICEVOX (voicevox.hiroshiba.jp) lalu buka; engine ikut
//      menyala di http://127.0.0.1:50021
//   b. Docker:  docker run --rm -p 127.0.0.1:50021:50021 voicevox/voicevox_engine:cpu-latest
// Cek: buka http://127.0.0.1:50021/docs di browser.
//
// .env backend (opsional):
//   VOICEVOX_URL=http://127.0.0.1:50021
//   VOICEVOX_SPEAKER=2              (id gaya suara, lihat --list)
//   VOICEVOX_SPEED=0.95             (1 = normal)
//   VOICEVOX_INTONATION=1.1         (>1 = intonasi lebih hidup)
//
// ATURAN LISENSI: setiap karakter punya aturan sendiri dan kredit "VOICEVOX:<nama>"
// WAJIB tampil di aplikasi. Kredit otomatis ditulis ke manifest.json dan ditampilkan
// di Pengaturan → SUARA. Baca aturan karakter yang dipilih di situs resminya dulu.

import { generateAll, parseArgs, readTexts } from './common.mjs';

const BASE = (process.env.VOICEVOX_URL || 'http://127.0.0.1:50021').replace(/\/+$/, '');
const SPEAKER = Number(process.env.VOICEVOX_SPEAKER || '2');
const SPEED = Number(process.env.VOICEVOX_SPEED || '0.95');
const INTONATION = Number(process.env.VOICEVOX_INTONATION || '1.1');

async function getSpeakers() {
  const res = await fetch(`${BASE}/speakers`);
  if (!res.ok) throw new Error(`/speakers HTTP ${res.status}`);
  return res.json(); // [{ name, styles: [{ name, id }] }]
}

async function listSpeakers() {
  const speakers = await getSpeakers();
  for (const sp of speakers) {
    console.log(`${sp.name}`);
    for (const st of sp.styles) console.log(`   id ${String(st.id).padStart(3)}  ${st.name}`);
  }
}

/** Cari nama karakter untuk kredit, contoh "VOICEVOX:四国めたん". */
async function creditFor(styleId) {
  const speakers = await getSpeakers();
  for (const sp of speakers) {
    const st = sp.styles.find((s) => s.id === styleId);
    if (st) return { credit: `VOICEVOX:${sp.name}`, voice: `${sp.name} (${st.name}) #${styleId}` };
  }
  throw new Error(`Speaker id ${styleId} tidak ada. Jalankan: npm run tts:voicevox:list`);
}

/** @param {string} text */
async function synth(text) {
  // 1) teks → query (bacaan, aksen, intonasi)
  const q = await fetch(`${BASE}/audio_query?${new URLSearchParams({ text, speaker: String(SPEAKER) })}`, {
    method: 'POST',
  });
  if (!q.ok) throw new Error(`audio_query HTTP ${q.status}: ${await q.text()}`);
  const query = await q.json();

  // 2) atur supaya enak untuk belajar
  query.speedScale = SPEED;
  query.intonationScale = INTONATION;
  query.prePhonemeLength = 0.1;
  query.postPhonemeLength = 0.15;
  query.outputSamplingRate = 44100; // bawaan 24000 Hz tidak diputar oleh sebagian pemutar
  query.outputStereo = false;

  // 3) query → WAV
  const s = await fetch(`${BASE}/synthesis?speaker=${SPEAKER}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'audio/wav' },
    body: JSON.stringify(query),
  });
  if (!s.ok) throw new Error(`synthesis HTTP ${s.status}: ${await s.text()}`);
  return Buffer.from(await s.arrayBuffer());
}

async function main() {
  const args = parseArgs();
  try {
    await fetch(`${BASE}/version`);
  } catch {
    throw new Error(`VOICEVOX ENGINE tidak menyala di ${BASE}. Buka aplikasi VOICEVOX atau jalankan Docker-nya dulu.`);
  }
  if (args.list) return listSpeakers();

  const { credit, voice } = await creditFor(SPEAKER);
  console.log(`Suara: ${voice} · kredit: ${credit}`);
  const texts = await readTexts(args.texts);
  await generateAll({
    engine: 'voicevox',
    ext: 'wav',
    voice,
    credit,
    synth,
    texts,
    force: args.force,
    concurrency: 1, // VOICEVOX di CPU: satu per satu lebih stabil
  });
}

main().catch((e) => {
  console.error('Gagal:', e instanceof Error ? e.message : e);
  process.exit(1);
});