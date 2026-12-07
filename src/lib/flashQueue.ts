import { startOfDay } from './date';
import { ratingPriority, retrievability, State, type StoredCard } from './fsrs';

export const FC_MIN = 15;
export const FC_MAX_COMEBACK = 30;
export const MATERIAL_HOLD_LIMIT = 15;

export type FlashMode = 'normal' | 'comeback';

export type FlashPlan = {
  mode: FlashMode;
  /** Semua kartu jatuh tempo saat ini, sudah urut prioritas. */
  dueIds: string[];
  /** Kartu yang jatuh tempo sebelum hari ini (tertunda). */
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

function entries(input: PlanInput, now: Date): Entry[] {
  const valid = input.isValid ?? (() => true);
  return Object.entries(input.cards)
    .filter(([id]) => valid(id))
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
  const nowMs = now.getTime();
  const todayStart = startOfDay(now).getTime();
  const all = entries(input, now);

  const due = all.filter((e) => e.due <= nowMs).sort(comparePriority);
  // Kartu baru (belum pernah dinilai) tidak dihitung tertunda: kartu dari materi hari ini
  // langsung jatuh tempo, tapi tidak boleh memicu mode kembali besok.
  const overdueCount = due.filter((e) => e.due < todayStart && e.card.state !== State.New).length;
  const mode: FlashMode = overdueCount > 0 || input.comebackStartedToday ? 'comeback' : 'normal';

  const takeDue = mode === 'comeback' ? due.slice(0, FC_MAX_COMEBACK) : due;
  const target = Math.min(all.length, Math.max(FC_MIN, takeDue.length));
  const early = all
    .filter((e) => e.due > nowMs)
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
  return Math.ceil((remainingDue - MATERIAL_HOLD_LIMIT) / FC_MAX_COMEBACK);
}

/** Perkiraan menit sesi (sama dengan APK: 8 detik per kartu). */
export function estimateMinutes(cardCount: number): number {
  return Math.max(1, Math.round((cardCount * 8) / 60));
}