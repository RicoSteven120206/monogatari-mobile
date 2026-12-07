import { toGrade, toState, type StoredCard } from '@/lib/fsrs';
import type { OutboxEvent, SyncedProgress } from '@/types/progress';
import type { CardDto, ProgressResponse, SyncEventDto } from '../api/types';

// ---------- kartu ----------
// Catatan ts-fsrs v6: field `elapsed_days` sudah dihapus dari Card,
// dan `state` bertipe enum State (0 New, 1 Learning, 2 Review, 3 Relearning).
// v3: `last_rating` ikut dikirim agar urutan prioritas sama di HP mana pun.
export function cardToDto(cardId: string, c: StoredCard): CardDto {
  return {
    card_id: cardId,
    state: c.state,
    due: c.due,
    stability: c.stability,
    difficulty: c.difficulty,
    scheduled_days: c.scheduled_days,
    learning_steps: c.learning_steps,
    reps: c.reps,
    lapses: c.lapses,
    last_review: c.last_review ?? null,
    last_rating: c.last_rating ?? null,
  };
}

export function cardFromDto(d: CardDto): StoredCard {
  return {
    state: toState(d.state),
    due: d.due,
    stability: d.stability,
    difficulty: d.difficulty,
    scheduled_days: d.scheduled_days,
    learning_steps: d.learning_steps,
    reps: d.reps,
    lapses: d.lapses,
    last_review: d.last_review ?? undefined,
    last_rating: toGrade(d.last_rating),
  };
}

// ---------- event ----------
export function eventToDto(e: OutboxEvent): SyncEventDto {
  return {
    event_id: e.eventId,
    type: e.type,
    occurred_at: e.occurredAt,
    payload: e.payload,
  };
}

// ---------- progres dari server ----------
export function progressFromDto(p: ProgressResponse): SyncedProgress {
  const cards: Record<string, StoredCard> = {};
  for (const d of p.cards) cards[d.card_id] = cardFromDto(d);

  const meetingsDone: Record<string, string> = {};
  for (const m of p.meetings_done) meetingsDone[m.meeting_id] = m.done_on;

  const storiesDone: Record<string, string> = {};
  for (const s of p.stories_done) storiesDone[s.story_id] = s.done_on;

  return { cards, meetingsDone, storiesDone };
}

// ---------- penggabungan ----------
const time = (iso?: string) => (iso ? new Date(iso).getTime() : 0);

/**
 * Pilih kartu yang paling baru di-review.
 * Jika waktunya sama, pilih yang jumlah review-nya lebih banyak.
 */
export function newerCard(a: StoredCard, b: StoredCard): StoredCard {
  const ta = time(a.last_review);
  const tb = time(b.last_review);
  if (ta !== tb) return ta > tb ? a : b;
  return b.reps > a.reps ? b : a;
}

/** Gabungkan dua catatan "selesai": ambil semua, dan simpan tanggal yang paling awal. */
function mergeDone(a: Record<string, string>, b: Record<string, string>): Record<string, string> {
  const out = { ...a };
  for (const [id, day] of Object.entries(b)) {
    out[id] = out[id] && out[id] < day ? out[id] : day;
  }
  return out;
}

/**
 * Gabungkan progres di HP dengan progres dari server (dipakai saat login).
 * Tidak ada progres yang hilang: kartu memakai versi terbaru,
 * pertemuan/cerita yang selesai di salah satu tempat dianggap selesai.
 */
export function mergeProgress(local: SyncedProgress, remote: SyncedProgress): SyncedProgress {
  const cards: Record<string, StoredCard> = { ...local.cards };
  for (const [id, rc] of Object.entries(remote.cards)) {
    cards[id] = cards[id] ? newerCard(cards[id], rc) : rc;
  }
  return {
    cards,
    meetingsDone: mergeDone(local.meetingsDone, remote.meetingsDone),
    storiesDone: mergeDone(local.storiesDone, remote.storiesDone),
  };
}