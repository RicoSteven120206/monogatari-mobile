const rawUrl = (process.env.EXPO_PUBLIC_API_URL ?? '').trim();

export const ENV = {
  /**
   * true  = versi DEMO (untuk tester): pita "DEMO", alat demo di Pengaturan, premium mode uji.
   * false = versi PRODUCTION (Play Store): semua alat demo hilang.
   * Di EAS: environment "preview" → true, environment "production" → false.
   */
  demo: process.env.EXPO_PUBLIC_DEMO === 'true',

  /**
   * Lewati waktu tunggu (hanya versi demo): pertemuan berikutnya langsung terbuka tanpa
   * menunggu besok — tanpa wajib flashcard dulu, tanpa batas 2 pertemuan per hari.
   * Urutan pertemuan tetap berlaku. Production (demo=false) selalu false.
   */
  skipWait: process.env.EXPO_PUBLIC_DEMO === 'true',

  /** Alamat backend (web admin Next.js) tanpa garis miring di akhir, contoh http://192.168.1.10:3000/api */
  apiUrl: rawUrl.replace(/\/+$/, ''),

  /** true = jangan panggil server, pakai konten bawaan saja */
  offlineOnly: process.env.EXPO_PUBLIC_OFFLINE_ONLY === 'true' || rawUrl === '',

  /** Batas waktu satu request ke server, dalam milidetik */
  timeoutMs: 15_000,

  /** Jumlah maksimal event yang dikirim dalam satu kali sinkron */
  syncBatchSize: 200,

  /** Kunci penyimpanan lokal. Naikkan versinya jika bentuk data berubah total. */
  storageKey: 'monogatari:v3',
} as const;