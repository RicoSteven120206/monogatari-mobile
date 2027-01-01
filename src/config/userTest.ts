// v8 · Paket C — KONFIGURASI MODE UJI COBA (EXPO_PUBLIC_USER_TEST=true).
// Satu siklus belajar Monogatari dalam 8 langkah berurutan. Langkah berikutnya baru terbuka
// setelah langkah sebelumnya selesai.
//   1 · Onboarding 1  : cara kerja aplikasi          (/uji/intro halaman 1)
//   2 · Onboarding 2  : cara kerja flashcard         (/uji/intro halaman 2)
//   3 · Materi        : Pertemuan 1 · Baris あ       (/materi/m1)
//   4 · Cerita        : cerita Pertemuan 1           (/cerita/s-m1)
//   5 · Latihan       : latihan Pertemuan 1          (/latihan/m1?pertemuan=1)
//   6 · Pengenalan    : asal kartu flashcard         (/uji/kartu)
//   7 · Flashcard     : flashcard interaktif HARI INI (/flashcard)
//   8 · Selesai       : hasil satu siklus            (/uji/selesai)
// Mode biasa (flag false) tidak terpengaruh sama sekali.

import { ENV } from './env';

/** true = aplikasi berjalan dalam mode uji coba. */
export const USER_TEST = ENV.userTest;

/** Pertemuan yang dipakai di uji coba. Pertemuan lain terkunci. */
export const UT_MEETING_ID = 'm1';

/** Jumlah langkah satu siklus. */
export const UT_TOTAL = 8;

export type UtStepInfo = {
  n: number;
  /** judul pendek di kartu langkah Beranda */
  short: string;
  /** label kecil di atas layar, mis. "MATERI" */
  tag: string;
};

export const UT_STEPS: UtStepInfo[] = [
  { n: 1, short: 'Cara kerja aplikasi', tag: 'ONBOARDING 1' },
  { n: 2, short: 'Cara kerja flashcard', tag: 'ONBOARDING 2' },
  { n: 3, short: 'Materi', tag: 'MATERI' },
  { n: 4, short: 'Cerita', tag: 'CERITA' },
  { n: 5, short: 'Latihan Pertemuan 1', tag: 'LATIHAN' },
  { n: 6, short: 'Pengenalan flashcard', tag: 'PENGENALAN' },
  { n: 7, short: 'Flashcard interaktif', tag: 'FLASHCARD' },
  { n: 8, short: 'Siklus selesai', tag: 'SELESAI' },
];

/** Perkiraan lama satu siklus (ditampilkan di onboarding). */
export const UT_MINUTES = 15;

/** Pesan untuk aksi yang tidak tersedia di mode uji coba. */
export const UT_UNAVAILABLE = 'Belum tersedia di versi uji coba';