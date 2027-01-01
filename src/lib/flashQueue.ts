// ATURAN FLASHCARD HARIAN (v7), dalam bentuk fungsi murni.
//
//  v7 — FLASHCARD MULAI HARI BERIKUTNYA:
//    Kartu yang dibuat atau disentuh HARI INI (kartu baru dari pertemuan hari ini, atau soal yang
//    salah di latihan hari ini) tidak masuk flashcard hari ini. Kartu itu baru muncul besok.
//    → Hari pertama (belum punya kartu dari hari sebelumnya) tidak ada flashcard sama sekali.
//
//  Jatuh tempo  : kartu yang jadwalnya jatuh kapan pun HARI INI (sesi flashcard sekali sehari).
//  Hari normal  : kartu jatuh tempo, minimal 15 kartu (ditambah "ulang lebih awal"),
//                 maksimal 20 kartu per hari, sisanya dicicil besok.
//  Mode kembali : ada kartu tertunda yang sudah lama tidak disentuh (tidak buka aplikasi / streak putus).
//                 Tetap maksimal 20 kartu per hari.
//  Materi baru  : saat mode kembali, materi ditahan sampai sisa tertunda <= 15.
//  Prioritas    : Salah (Lupa) → Sulit → Bisa / belum dinilai → Mudah (paling belakang).
//                 Dalam kelompok yang sama: peluang ingat paling kecil dulu, lalu jatuh tempo paling lama.
//  Semua jenis kartu (huruf, kanji, kata) dihitung.

import { addDays, startOfDay } from './date';
import { ratingPriority, retrievability, State, type StoredCard } from './fsrs';

export const FC_MIN = 15;
/** v7: batas kartu per hari (semua mode). */
export const FC_MAX_DAILY = 20;
/** Nama lama, dipakai teks layar. Sama dengan FC_MAX_DAILY. */
export const FC_MAX_COMEBACK = FC_MAX_DAILY;
export const MATERIAL_HOLD_LIMIT = 15;

export type FlashMode = 'normal' | 'comeback';

export type FlashPlan = {
  mode: FlashMode;
  /** Semua kartu jatuh tempo saat ini, sudah urut prioritas. */
  dueIds: string[];
  /** Kartu tertunda (lama tidak disentuh). */
  overdueCount: number;
  /** Kartu untuk sesi hari ini, sudah urut prioritas. */
  sessionIds: string[];
  /** Bagian dari sessionIds yang merupakan "ulang lebih awal". */
  earlyIds: string[];
  /** Kartu jatuh tempo yang tidak masuk sesi hari ini (dicicil besok). */
  restCount: number;
};

export type PlanInput = {
  cards: Record<string, StoredCard>;
  now?: Date;
  /** Kartu yang kontennya masih ada. Kartu yang dihapus admin tidak dijadwalkan. */
  isValid?: (id: string) => boolean;
  /** true jika sesi mode kembali sudah dimulai hari ini (agar mode tidak berubah di tengah hari). */
  comebackStartedToday?: boolean;
};

type Entry = { id: string; card: StoredCard; prio: number; r: number; due: number };

/** Waktu kartu terakhir disentuh: tanggal dinilai, atau (kartu baru) tanggal dibuat. */
function touchedAt(card: StoredCard): number {
  return new Date(card.last_review ?? card.due).getTime();
}

/** v7: kartu yang dibuat / dinilai hari ini baru boleh muncul di flashcard besok. */
export function touchedToday(card: StoredCard, now: Date = new Date()): boolean {
  return touchedAt(card) >= startOfDay(now).getTime();
}

function entries(input: PlanInput, now: Date): Entry[] {
  const valid = input.isValid ?? (() => true);
  return Object.entries(input.cards)
    .filter(([id, card]) => valid(id) && !touchedToday(card, now))
    .map(([id, card]) => ({
      id,
      card,
      prio: ratingPriority(card),
      r: retrievability(card, now),
      due: new Date(card.due).getTime(),
    }));
}

/** Urutan prioritas: Lupa → Sulit → Bisa/baru → Mudah, lalu peluang ingat terkecil, lalu jatuh tempo terlama. */
function comparePriority(a: Entry, b: Entry): number {
  return a.prio - b.prio || a.r - b.r || a.due - b.due || a.id.localeCompare(b.id);
}

/** Urutan untuk kartu "ulang lebih awal": prioritas penilaian dulu, lalu jadwal paling dekat. */
function compareEarly(a: Entry, b: Entry): number {
  return a.prio - b.prio || a.due - b.due || a.id.localeCompare(b.id);
}

export function planFlashcards(input: PlanInput): FlashPlan {
  const now = input.now ?? new Date();
  const todayStart = startOfDay(now).getTime();
  const yesterdayStart = startOfDay(addDays(now, -1)).getTime();
  const tomorrowStart = startOfDay(addDays(now, 1)).getTime();
  const all = entries(input, now);

  // v7: flashcard dikerjakan sekali sehari → kartu yang jatuh tempo kapan pun HARI INI ikut sesi pagi ini.
  const due = all.filter((e) => e.due < tomorrowStart).sort(comparePriority);
  // Tertunda = jatuh tempo sebelum hari ini DAN sudah tidak disentuh sejak sebelum kemarin.
  // Kartu baru (belum pernah dinilai) dan kartu yang dinilai kemarin tidak memicu mode kembali.
  const overdueCount = due.filter(
    (e) => e.due < todayStart && e.card.state !== State.New && touchedAt(e.card) < yesterdayStart,
  ).length;
  const mode: FlashMode = overdueCount > 0 || input.comebackStartedToday ? 'comeback' : 'normal';

  const takeDue = due.slice(0, FC_MAX_DAILY);
  const target = Math.min(all.length, Math.max(FC_MIN, takeDue.length));
  const early = all
    .filter((e) => e.due >= tomorrowStart)
    .sort(compareEarly)
    .slice(0, Math.max(0, target - takeDue.length));

  return {
    mode,
    dueIds: due.map((e) => e.id),
    overdueCount,
    sessionIds: [...takeDue, ...early].map((e) => e.id),
    earlyIds: early.map((e) => e.id),
    restCount: due.length - takeDue.length,
  };
}

/** Materi baru ditahan jika mode kembali dan sisa kartu tertunda masih lebih dari 15. */
export function shouldHoldMaterial(mode: FlashMode, remainingDue: number): boolean {
  return mode === 'comeback' && remainingDue > MATERIAL_HOLD_LIMIT;
}

/** Perkiraan hari cicilan sampai materi baru terbuka lagi. */
export function daysUntilMaterial(remainingDue: number): number {
  if (remainingDue <= MATERIAL_HOLD_LIMIT) return 0;
  return Math.ceil((remainingDue - MATERIAL_HOLD_LIMIT) / FC_MAX_DAILY);
}

/** Perkiraan menit sesi (soal interaktif ± 12 detik per kartu). */
export function estimateMinutes(cardCount: number): number {
  return Math.max(1, Math.round((cardCount * 12) / 60));
}