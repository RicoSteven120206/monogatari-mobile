// Konfigurasi aplikasi dari file .env (lihat .env.example) atau dari Environment variables di expo.dev.
// Catatan: Expo hanya membaca variabel berawalan EXPO_PUBLIC_, dan namanya harus
// ditulis lengkap seperti di bawah (process.env[nama] tidak akan terbaca).

const rawUrl = (process.env.EXPO_PUBLIC_API_URL ?? '').trim();

/**
 * v8 · Paket C — MODE UJI COBA (user testing): EXPO_PUBLIC_USER_TEST=true
 * Satu siklus belajar 8 langkah (onboarding singkat → materi → cerita → latihan → flashcard → selesai),
 * tanpa akun, tanpa server, tanpa pita DEMO. Lihat src/config/userTest.ts.
 */
const userTest = process.env.EXPO_PUBLIC_USER_TEST === 'true';
const demo = process.env.EXPO_PUBLIC_DEMO === 'true' && !userTest;

export const ENV = {
  /**
   * true  = versi DEMO (untuk tester): pita "DEMO", alat demo di Pengaturan, premium mode uji.
   * false = versi PRODUCTION (Play Store): semua alat demo hilang.
   * Di EAS: environment "preview" → true, environment "production" → false.
   * v8: selalu false di mode uji coba (pita & alat demo disembunyikan).
   */
  demo,

  /** v8 · Paket C: true = mode uji coba 8 langkah (lihat src/config/userTest.ts). */
  userTest,

  /**
   * Lewati waktu tunggu (hanya versi demo): pertemuan berikutnya langsung terbuka tanpa
   * menunggu besok — tanpa wajib flashcard dulu, tanpa batas 2 pertemuan per hari.
   * Urutan pertemuan tetap berlaku. Production (demo=false) selalu false.
   */
  skipWait: demo,

  /** Alamat backend (web admin Next.js) tanpa garis miring di akhir, contoh http://192.168.1.10:3000/api */
  apiUrl: rawUrl.replace(/\/+$/, ''),

  /** true = jangan panggil server, pakai konten bawaan saja (v8: selalu true di mode uji coba) */
  offlineOnly: process.env.EXPO_PUBLIC_OFFLINE_ONLY === 'true' || rawUrl === '' || userTest,

  /**
   * Sumber suara bahasa Jepang (v5.3):
   *   device   = suara HP saja (expo-speech) — gratis, offline, kualitas tergantung HP
   *   google   = file audio Google Cloud TTS "Chirp 3: HD" dari server (expo-audio)
   *   voicevox = file audio VOICEVOX dari server (expo-audio) — WAJIB tampilkan kredit
   * Jika file audio belum ada / server mati → otomatis kembali ke suara HP.
   */
  audioEngine: ((): 'device' | 'google' | 'voicevox' => {
    const v = (process.env.EXPO_PUBLIC_AUDIO_ENGINE ?? '').trim();
    return v === 'google' || v === 'voicevox' ? v : 'device';
  })(),

  /** Batas waktu satu request ke server, dalam milidetik */
  timeoutMs: 15_000,

  /** Jumlah maksimal event yang dikirim dalam satu kali sinkron */
  syncBatchSize: 200,

  /** Kunci penyimpanan lokal. Naikkan versinya jika bentuk data berubah total. */
  storageKey: 'monogatari:v3',
} as const;