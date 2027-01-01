// Semua urusan FSRS ada di sini (pustaka ts-fsrs v6).
// Pengaturan Monogatari:
//   - target ingat 0,9
//   - fuzz aktif (jadwal diacak sedikit agar kartu tidak menumpuk di hari yang sama)
//   - langkah jangka pendek (short-term) dimatikan
//   - premium: interval maksimal dibatasi sampai tanggal ujian
//   - kartu "dikuasai" jika stability >= 21 hari
//   - BARU (v3): kartu menyimpan penilaian terakhir (last_rating) untuk prioritas antrean
//   - BARU (v8): kartu menyimpan RIWAYAT INDIKATOR (history, maks. 8 terakhir) dari cara menjawab:
//     waktu, petunjuk, dan jenis soal. Hanya di perangkat (tidak dikirim ke server).

import { createEmptyCard, fsrs, generatorParameters, Rating, State, type Card, type Grade } from 'ts-fsrs';
import { daysBetween, parseDayKey } from './date';

export { Rating, State };
export type { Grade };

export const REQUEST_RETENTION = 0.9;
export const MASTERED_STABILITY = 21;
const NO_LIMIT_DAYS = 36500;

/**
 * Kartu seperti disimpan di HP/server (tanggal berupa string ISO).
 * last_rating: penilaian terakhir (1 Lupa, 2 Sulit, 3 Bisa, 4 Mudah).
 * Kosong = kartu belum pernah dinilai.
 */
export type StoredCard = Omit<Card, 'due' | 'last_review'> & {
  due: string;
  last_review?: string;
  last_rating?: Grade;
  /** v8: riwayat indikator (terlama di depan, maks. HISTORY_MAX). */
  history?: CardHistoryEntry[];
};

/** v8: satu kali kartu dinilai otomatis dari cara menjawab. */
export type CardHistoryEntry = {
  at: string;        // ISO
  rating: Grade;     // indikator hasil (Lupa / Sulit / Bisa / Mudah)
  ms: number;        // lama menjawab
  hints: number;     // petunjuk yang dipakai (0–2)
  from: 'flashcard' | 'latihan';
};

export const HISTORY_MAX = 8;

/** Tambahkan satu entri riwayat ke kartu (kartu lama tidak diubah). */
export function withHistory(card: StoredCard, entry: CardHistoryEntry, prev?: CardHistoryEntry[]): StoredCard {
  const list = [...(prev ?? card.history ?? []), entry];
  return { ...card, history: list.slice(-HISTORY_MAX) };
}

export type GradeKey = 'again' | 'hard' | 'good' | 'easy';

/** v8: kunci tiap nilai FSRS. */
export const GRADE_KEY_OF: Record<number, GradeKey> = {
  [Rating.Again]: 'again',
  [Rating.Hard]: 'hard',
  [Rating.Good]: 'good',
  [Rating.Easy]: 'easy',
};

/** Urutan dan label tombol penilaian. Warnanya diatur di theme (gradeColors). */
export const GRADES: { grade: Grade; key: GradeKey; label: string; hint: string }[] = [
  { grade: Rating.Again, key: 'again', label: 'Lupa', hint: 'tidak ingat → muncul lagi besok' },
  { grade: Rating.Hard, key: 'hard', label: 'Sulit', hint: 'ingat, tapi susah payah' },
  { grade: Rating.Good, key: 'good', label: 'Bisa', hint: 'ingat setelah berpikir sebentar' },
  { grade: Rating.Easy, key: 'easy', label: 'Mudah', hint: 'langsung ingat' },
];

export type SchedulerOptions = {
  premium: boolean;
  examDate: string | null; // "YYYY-MM-DD"
  now?: Date;
};

/** Hitung batas interval: premium + tanggal ujian di masa depan → sisa hari sampai ujian. */
export function maxIntervalDays({ premium, examDate, now = new Date() }: SchedulerOptions): number {
  if (!premium || !examDate) return NO_LIMIT_DAYS;
  const left = daysBetween(now, parseDayKey(examDate));
  return left > 0 ? left : NO_LIMIT_DAYS;
}

export function makeScheduler(opts: SchedulerOptions) {
  return fsrs(
    generatorParameters({
      request_retention: REQUEST_RETENTION,
      enable_fuzz: true,
      enable_short_term: false,
      maximum_interval: maxIntervalDays(opts),
    }),
  );
}

// Penjadwal tanpa batas ujian, hanya untuk menghitung peluang ingat (retrievability).
const plainScheduler = fsrs(generatorParameters({ request_retention: REQUEST_RETENTION, enable_short_term: false }));

// ---------- konversi simpan/muat ----------
export function toStored(card: Card, lastRating?: Grade): StoredCard {
  return {
    ...card,
    due: card.due.toISOString(),
    last_review: card.last_review ? card.last_review.toISOString() : undefined,
    ...(lastRating ? { last_rating: lastRating } : {}),
  };
}

export function fromStored(c: StoredCard): Card {
  const { last_rating: _ignored, history: _history, ...rest } = c;
  return {
    ...rest,
    due: new Date(c.due),
    last_review: c.last_review ? new Date(c.last_review) : undefined,
  };
}

export function newStoredCard(now: Date = new Date()): StoredCard {
  return toStored(createEmptyCard(now));
}

// ---------- operasi kartu ----------
/** Nilai satu kartu, kembalikan kartu baru (yang lama tidak diubah). Penilaian disimpan di last_rating. */
export function reviewStoredCard(card: StoredCard, grade: Grade, opts: SchedulerOptions): StoredCard {
  const now = opts.now ?? new Date();
  const { card: next } = makeScheduler(opts).next(fromStored(card), now, grade);
  return toStored(next, grade);
}

/** Jumlah hari sampai kartu muncul lagi untuk tiap tombol. */
export function previewIntervals(card: StoredCard, opts: SchedulerOptions): Record<GradeKey, number> {
  const now = opts.now ?? new Date();
  const preview = makeScheduler(opts).repeat(fromStored(card), now);
  return {
    again: preview[Rating.Again].card.scheduled_days,
    hard: preview[Rating.Hard].card.scheduled_days,
    good: preview[Rating.Good].card.scheduled_days,
    easy: preview[Rating.Easy].card.scheduled_days,
  };
}

/**
 * Peluang ingat saat ini (0..1). Kartu baru = 0.
 * Makin kecil, makin rawan lupa.
 */
export function retrievability(card: StoredCard, now: Date = new Date()): number {
  if (card.state === State.New || !card.last_review) return 0;
  try {
    return plainScheduler.retrievability(fromStored(card), now) as number;
  } catch {
    return 0;
  }
}

/**
 * Urutan prioritas berdasarkan penilaian terakhir:
 *   0 = Lupa, 1 = Sulit, 2 = Bisa (sedang) atau kartu yang belum pernah dinilai, 3 = Mudah (paling belakang).
 */
export function ratingPriority(card: StoredCard): number {
  switch (card.last_rating) {
    case Rating.Again:
      return 0;
    case Rating.Hard:
      return 1;
    case Rating.Easy:
      return 3;
    default:
      return 2;
  }
}

/** Ubah angka dari server (0..3) menjadi State. Nilai aneh dianggap kartu baru. */
export function toState(n: number): State {
  return n === State.Learning || n === State.Review || n === State.Relearning ? n : State.New;
}

/** Ubah angka dari server (1..4) menjadi Grade. Nilai lain = belum pernah dinilai. */
export function toGrade(n: unknown): Grade | undefined {
  return n === Rating.Again || n === Rating.Hard || n === Rating.Good || n === Rating.Easy ? n : undefined;
}

export function isDue(card: StoredCard, now: Date = new Date()): boolean {
  return new Date(card.due).getTime() <= now.getTime();
}

export function isMastered(card: StoredCard): boolean {
  return card.stability >= MASTERED_STABILITY;
}

/** Label interval di bawah tombol, contoh "3 hari", "2 bln", "1.5 thn". */
export function intervalLabel(days: number): string {
  if (days < 1) return 'hari ini';
  if (days < 31) return `${days} hari`;
  if (days < 365) return `${Math.round(days / 30)} bln`;
  return `${(days / 365).toFixed(1)} thn`;
}