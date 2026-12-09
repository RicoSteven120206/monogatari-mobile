const rawUrl = (process.env.EXPO_PUBLIC_API_URL ?? '').trim();

export const ENV = {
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