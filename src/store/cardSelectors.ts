// SELEKTOR KARTU FLASHCARD (v8) — indikator otomatis & riwayatnya. Fungsi murni.
//
// Indikator kartu = penilaian terakhir dari cara menjawab (last_rating):
//   Lupa (again) · Sulit (hard) · Bisa (good) · Mudah (easy) · Baru (belum pernah dinilai)
// Riwayat diambil dari card.history (v8). Kartu lama tanpa riwayat memakai last_rating + last_review.
//
// Dipakai oleh: Progres (grafik 7 hari berwarna indikator), halaman Kartu (/kartu), dan
// layar hasil flashcard (kartu naik / turun) serta latihan tambahan kartu sulit.

import { cardFace } from '@/lib/cards';
import { dayKey, lastDays } from '@/lib/date';
import { GRADE_KEY_OF, intervalLabel, Rating, type CardHistoryEntry, type GradeKey, type StoredCard } from '@/lib/fsrs';
import type { AppContent } from '@/types/content';
import type { AppState } from './types';

export type Indicator = GradeKey | 'new';

export const INDICATOR_ORDER: GradeKey[] = ['again', 'hard', 'good', 'easy'];

export const INDICATOR_LABEL: Record<Indicator, string> = {
  again: 'Lupa',
  hard: 'Sulit',
  good: 'Bisa',
  easy: 'Mudah',
  new: 'Baru',
};

export const INDICATOR_EMOJI: Record<Indicator, string> = {
  again: '😵',
  hard: '😬',
  good: '🙂',
  easy: '😎',
  new: '🌱',
};

/** Indikator kartu saat ini. */
export function indicatorOf(card: StoredCard): Indicator {
  return card.last_rating ? GRADE_KEY_OF[card.last_rating] : 'new';
}

/** Riwayat kartu (kartu lama tanpa history: satu entri dari penilaian terakhir). */
export function historyOf(card: StoredCard): CardHistoryEntry[] {
  if (card.history?.length) return card.history;
  if (card.last_rating && card.last_review) {
    return [{ at: card.last_review, rating: card.last_rating, ms: 0, hints: 0, from: 'flashcard' }];
  }
  return [];
}

/** Jumlah kartu per indikator (hanya kartu yang kontennya masih ada). */
export function indicatorCounts(s: AppState, content: AppContent): Record<Indicator, number> {
  const out: Record<Indicator, number> = { again: 0, hard: 0, good: 0, easy: 0, new: 0 };
  for (const [id, card] of Object.entries(s.cards)) {
    if (!cardFace(content, id)) continue;
    out[indicatorOf(card)] += 1;
  }
  return out;
}

export type DayIndicators = { key: string; total: number } & Record<GradeKey, number>;

/** Berapa kali kartu dinilai per hari dalam 7 hari terakhir, dipisah per indikator. */
export function reviewsByIndicatorLast7(s: AppState, now: Date = new Date()): DayIndicators[] {
  const days = lastDays(7, now);
  const map = new Map<string, DayIndicators>(days.map((key) => [key, { key, total: 0, again: 0, hard: 0, good: 0, easy: 0 }]));
  for (const card of Object.values(s.cards)) {
    for (const h of historyOf(card)) {
      const d = map.get(dayKey(new Date(h.at)));
      if (!d) continue;
      d[GRADE_KEY_OF[h.rating]] += 1;
      d.total += 1;
    }
  }
  return days.map((k) => map.get(k)!);
}

/** Perubahan indikator kartu pada penilaian terakhir dibanding sebelumnya. */
export function indicatorChange(card: StoredCard): { from: GradeKey; to: GradeKey; up: boolean } | null {
  const h = card.history ?? [];
  if (h.length < 2) return null;
  const from = GRADE_KEY_OF[h[h.length - 2].rating];
  const to = GRADE_KEY_OF[h[h.length - 1].rating];
  if (from === to) return null;
  return { from, to, up: INDICATOR_ORDER.indexOf(to) > INDICATOR_ORDER.indexOf(from) };
}

export type CardRow = {
  id: string;
  front: string;
  reading?: string;
  meaning: string;
  kind: 'Huruf' | 'Kanji' | 'Kosakata';
  indicator: Indicator;
  history: GradeKey[];
  due: string;
  dueLabel: string;
  lastHints: number;
};

/** Label "muncul lagi" untuk daftar kartu. */
export function dueLabel(due: string, now: Date = new Date()): string {
  const ms = new Date(due).getTime() - now.getTime();
  if (ms <= 0) return 'hari ini';
  const minutes = Math.round(ms / 60000);
  if (minutes < 60) return `${minutes} menit lagi`;
  const todayEnd = new Date(now);
  todayEnd.setHours(23, 59, 59, 999);
  if (new Date(due).getTime() <= todayEnd.getTime()) return 'hari ini';
  const days = Math.max(1, Math.round(ms / 86400000));
  return days === 1 ? 'besok' : intervalLabel(days) + ' lagi';
}

/** Semua kartu untuk halaman Kartu, urut: yang paling cepat muncul lagi di atas. */
export function cardRows(s: AppState, content: AppContent, now: Date = new Date()): CardRow[] {
  const rows: CardRow[] = [];
  for (const [id, card] of Object.entries(s.cards)) {
    const face = cardFace(content, id);
    if (!face) continue;
    const hist = historyOf(card);
    rows.push({
      id,
      front: face.front,
      reading: face.reading,
      meaning: face.kind === 'huruf' ? face.romaji : face.meaning ?? face.romaji,
      kind: face.kind === 'huruf' ? 'Huruf' : face.kind === 'kanji' ? 'Kanji' : 'Kosakata',
      indicator: indicatorOf(card),
      history: hist.map((h) => GRADE_KEY_OF[h.rating]),
      due: card.due,
      dueLabel: card.last_rating || new Date(card.due).getTime() > now.getTime() ? dueLabel(card.due, now) : 'siap di flashcard',
      lastHints: hist.length ? hist[hist.length - 1].hints : 0,
    });
  }
  return rows.sort((a, b) => new Date(a.due).getTime() - new Date(b.due).getTime());
}

/** Kartu berindikator Lupa / Sulit untuk latihan tambahan (tidak mengubah jadwal). */
export function hardCardIds(s: AppState, content: AppContent, limit = 10): string[] {
  return Object.entries(s.cards)
    .filter(([id, c]) => (c.last_rating === Rating.Again || c.last_rating === Rating.Hard) && !!cardFace(content, id))
    .sort(([, a], [, b]) => (a.last_rating ?? 0) - (b.last_rating ?? 0) || new Date(a.due).getTime() - new Date(b.due).getTime())
    .slice(0, limit)
    .map(([id]) => id);
}