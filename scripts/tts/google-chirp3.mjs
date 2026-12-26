// PEMBUAT AUDIO — Google Cloud Text-to-Speech, suara "Chirp 3: HD" bahasa Jepang.
// Jalankan dari folder backend:   npm run tts:google
// Ulang semua:                    npm run tts:google -- --force
//
// Persiapan (sekali):
//   1. Google Cloud Console → buat/pilih project → aktifkan "Cloud Text-to-Speech API"
//      (perlu akun penagihan/billing).
//   2. IAM → Service Accounts → buat akun → Keys → Add key → JSON → unduh.
//      Simpan misalnya di  D:\Monogatari\monogatari-backend\secrets\google-tts.json
//      dan JANGAN di-commit (tambahkan  secrets/  ke .gitignore).
//   3. Di .env backend:
//        GOOGLE_APPLICATION_CREDENTIALS=./secrets/google-tts.json
//        TTS_GOOGLE_VOICE=ja-JP-Chirp3-HD-Kore      (opsional)
//        TTS_GOOGLE_RATE=0.95                       (opsional, 1 = normal)
//   4. npm install @google-cloud/text-to-speech
//
// Contoh nama suara (perempuan): Kore, Aoede, Leda, Zephyr · (laki-laki): Charon, Puck, Fenrir, Orus
// → ja-JP-Chirp3-HD-<Nama>. Dengarkan contohnya di dokumentasi Chirp 3: HD lalu pilih satu.
//
// PENTING: kunci Google hanya ada di backend. Aplikasi HP cukup memutar file hasilnya.

import textToSpeech from '@google-cloud/text-to-speech';
import { generateAll, parseArgs, readTexts } from './common.mjs';

const VOICE = process.env.TTS_GOOGLE_VOICE || 'ja-JP-Chirp3-HD-Kore';
const RATE = Number(process.env.TTS_GOOGLE_RATE || '0.95');

const client = new textToSpeech.TextToSpeechClient();

/** @param {string} text */
async function synth(text) {
  const request = {
    input: { text },
    voice: { languageCode: 'ja-JP', name: VOICE },
    audioConfig: {
      audioEncoding: 'MP3',
      ...(RATE && RATE !== 1 ? { speakingRate: RATE } : {}),
    },
  };
  const [res] = await client.synthesizeSpeech(request);
  if (!res.audioContent) throw new Error('audioContent kosong');
  return Buffer.from(res.audioContent);
}

async function main() {
  const args = parseArgs();
  try {
    await client.initialize(); // cek kunci Google lebih dulu
  } catch (e) {
    throw new Error(
      `Kunci Google tidak terbaca (${e instanceof Error ? e.message : e}).\n` +
        'Isi GOOGLE_APPLICATION_CREDENTIALS di .env dengan path file JSON service account,\n' +
        'atau login dengan: gcloud auth application-default login',
    );
  }
  const texts = await readTexts(args.texts);
  await generateAll({
    engine: 'google',
    ext: 'mp3',
    voice: VOICE,
    credit: null,
    synth,
    texts,
    force: args.force,
    concurrency: 3,
  });
}

main().catch((e) => {
  console.error('Gagal:', e instanceof Error ? e.message : e);
  process.exit(1);
});