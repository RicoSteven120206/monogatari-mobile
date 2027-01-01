// v8 · Paket C — DATA CONTOH MODE UJI COBA (hanya-baca).
// Dipakai tab Simulasi, Progres, dan Profil saat EXPO_PUBLIC_USER_TEST=true supaya peserta uji coba
// bisa melihat tampilan lengkap tanpa harus belajar berminggu-minggu. Data ini TIDAK PERNAH ditulis
// ke penyimpanan progres pengguna; hasil asli uji coba ada di layar Selesai & Beranda.

export const SAMPLE_EXAM = {
  daysLeft: 45,
  dateLabel: '15 Feb',
  lastScore: 168,
  pass: 200,
  min: 10,
  max: 250,
};

export type SamplePackage = { no: number; title: string; meta: string; done: boolean; score?: number };

export const SAMPLE_PACKAGES: SamplePackage[] = [
  { no: 3, title: 'Edisi Januari 2027', meta: '50 soal · 60 menit', done: false },
  { no: 2, title: 'Edisi Desember 2026', meta: 'Selesai · skor 168', done: true, score: 168 },
  { no: 1, title: 'Edisi Perdana', meta: 'Selesai · skor 152', done: true, score: 152 },
];

export const SAMPLE_PACKAGE_INFO = '4 bagian · 50 soal · 60 menit';

export const SAMPLE_QUOTA = { left: 2, limit: 3 };

export const SAMPLE_STATS = { streak: 12, cards: 186, hours: 9 };

/** Menit belajar 7 hari terakhir (Sen → Min). */
export const SAMPLE_MINUTES: { day: string; min: number }[] = [
  { day: 'S', min: 18 },
  { day: 'S', min: 32 },
  { day: 'R', min: 12 },
  { day: 'K', min: 40 },
  { day: 'J', min: 26 },
  { day: 'S', min: 10 },
  { day: 'M', min: 38 },
];

export const SAMPLE_PHASES: { name: string; pct: number; color: 'red' | 'blue' | 'green' }[] = [
  { name: 'Hiragana', pct: 100, color: 'red' },
  { name: 'Katakana', pct: 60, color: 'blue' },
  { name: 'Lanjut A1–A2', pct: 12, color: 'green' },
];

/** Kondisi kartu contoh (indikator otomatis). */
export const SAMPLE_INDICATORS = { again: 14, hard: 22, good: 96, easy: 54 };

export const SAMPLE_PROFILE = {
  name: 'Ayu (contoh)',
  email: 'ayu@contoh.id',
  plan: 'Premium 3 bulan',
  tickets: 3,
  examDate: '15 Feb',
  studyTime: '19.00',
};