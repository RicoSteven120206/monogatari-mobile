import { createEmptyCard, fsrs, generatorParameters, Rating, State, type Card, type Grade } from 'ts-fsrs';
import { daysBetween, parseDayKey } from './date';

export { Rating, State };
export type { Grade };

export const REQUEST_RETENTION = 0.9;
export const MASTERED_STABILITY = 21;
const NO_LIMIT_DAYS = 36500;

/** Kartu seperti disimpan di HP/server (tanggal berupa string ISO). */
export type StoredCard = Omit<Card, 'due' | 'last_review'> & {
  due: string;
  last_review?: string;
};

export type GradeKey = 'again' | 'hard' | 'good' | 'easy';

/** Urutan dan label tombol penilaian. Warnanya diatur di theme (gradeColors). */
export const GRADES: { grade: Grade; key: GradeKey; label: string; hint: string }[] = [
  { grade: Rating.Again, key: 'again', label: 'Lupa', hint: 'tidak ingat → diulang lagi di sesi ini' },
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

// ---------- konversi simpan/muat ----------
export function toStored(card: Card): StoredCard {
  return {
    ...card,
    due: card.due.toISOString(),
    last_review: card.last_review ? card.last_review.toISOString() : undefined,
  };
}

export function fromStored(c: StoredCard): Card {
  return {
    ...c,
    due: new Date(c.due),
    last_review: c.last_review ? new Date(c.last_review) : undefined,
  };
}

export function newStoredCard(now: Date = new Date()): StoredCard {
  return toStored(createEmptyCard(now));
}

// ---------- operasi kartu ----------
/** Nilai satu kartu, kembalikan kartu baru (yang lama tidak diubah). */
export function reviewStoredCard(card: StoredCard, grade: Grade, opts: SchedulerOptions): StoredCard {
  const now = opts.now ?? new Date();
  const { card: next } = makeScheduler(opts).next(fromStored(card), now, grade);
  return toStored(next);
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

/** Ubah angka dari server (0..3) menjadi State. Nilai aneh dianggap kartu baru. */
export function toState(n: number): State {
  return n === State.Learning || n === State.Review || n === State.Relearning ? n : State.New;
}

export function isDue(card: StoredCard, now: Date = new Date()): boolean {
  return new Date(card.due).getTime() <= now.getTime();
}

export function isMastered(card: StoredCard): boolean {
  return card.stability >= MASTERED_STABILITY;
}

/** Label interval di bawah tombol, contoh "3 hr", "2 bln", "1.5 th". */
export function intervalLabel(days: number): string {
  if (days < 1) return 'hari ini';
  if (days < 30) return `${days} hr`;
  if (days < 365) return `${Math.round(days / 30)} bln`;
  return `${(days / 365).toFixed(1)} th`;
}