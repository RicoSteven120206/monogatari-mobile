import { ENV } from '@/config/env';
import { cardFace, cardIdsForMeeting } from '@/lib/cards';
import { addDays, dayKey, daysBetween, lastDays, parseDayKey } from '@/lib/date';
import {
  daysUntilMaterial,
  estimateMinutes,
  FC_MAX_COMEBACK,
  MATERIAL_HOLD_LIMIT,
  planFlashcards,
  shouldHoldMaterial,
  type FlashMode,
  type FlashPlan,
} from '@/lib/flashQueue';
import { isMastered } from '@/lib/fsrs';
import type { AppContent, ExamType, Meeting, QuestionSet, Story } from '@/types/content';
import type { AppState, HelpLevel } from './types';

export const MAX_NEW_PER_DAY = 2;
export const FREE_SIMULATIONS = 1;
export const ACTIVE_MIN_SECONDS = 60; // dihitung "aktif" jika belajar >= 1 menit atau menilai kartu

// ---------- flashcard ----------
/** Rencana flashcard saat ini (urutan prioritas, mode normal/kembali, kartu ulang lebih awal). */
export function flashPlan(s: AppState, content: AppContent, now: Date = new Date()): FlashPlan {
  return planFlashcards({
    cards: s.cards,
    now,
    isValid: (id) => cardFace(content, id) !== null,
    comebackStartedToday: !!s.activity[dayKey(now)]?.comeback,
  });
}

/** Id kartu yang jatuh tempo, urut prioritas (Lupa → Sulit → Bisa → Mudah). */
export function dueCardIds(s: AppState, content: AppContent, now: Date = new Date()): string[] {
  return flashPlan(s, content, now).dueIds;
}

export function flashcardDoneToday(s: AppState, now: Date = new Date()): boolean {
  return !!s.activity[dayKey(now)]?.fcDone;
}

export type FlashStatus =
  | { kind: 'none' }                                             // belum punya kartu (hari pertama)
  | { kind: 'todo'; plan: FlashPlan; minutes: number }           // sesi hari ini belum selesai
  | { kind: 'done'; mode: FlashMode; remaining: number; hold: boolean; daysLeft: number };

/** Status flashcard hari ini, dipakai Beranda, kunci materi, dan layar flashcard. */
export function flashStatus(s: AppState, content: AppContent, now: Date = new Date()): FlashStatus {
  const plan = flashPlan(s, content, now);
  if (flashcardDoneToday(s, now)) {
    const remaining = plan.dueIds.length;
    return {
      kind: 'done',
      mode: plan.mode,
      remaining,
      hold: shouldHoldMaterial(plan.mode, remaining),
      daysLeft: daysUntilMaterial(remaining),
    };
  }
  if (plan.sessionIds.length === 0) return { kind: 'none' };
  return { kind: 'todo', plan, minutes: estimateMinutes(plan.sessionIds.length) };
}

/**
 * Antrean sesi flashcard saat layar dibuka.
 * - belum selesai hari ini: rencana lengkap (min. 15, mode kembali maks. 30)
 * - sudah selesai, hari normal: hanya kartu yang jatuh tempo lagi (tanpa tambahan)
 * - sudah selesai, mode kembali: kosong (batas 30 kartu per hari)
 */
export function sessionQueue(s: AppState, content: AppContent, now: Date = new Date()): { plan: FlashPlan; ids: string[] } {
  const plan = flashPlan(s, content, now);
  if (!flashcardDoneToday(s, now)) return { plan, ids: plan.sessionIds };
  return { plan, ids: plan.mode === 'comeback' ? [] : plan.dueIds };
}

export function masteredCount(s: AppState): number {
  return Object.values(s.cards).filter(isMastered).length;
}

export { FC_MAX_COMEBACK, MATERIAL_HOLD_LIMIT };

// ---------- pertemuan ----------
export function meetingsDoneToday(s: AppState, now: Date = new Date()): number {
  const k = dayKey(now);
  return Object.values(s.meetingsDone).filter((d) => d === k).length;
}

export function nextMeeting(s: AppState, content: AppContent): Meeting | undefined {
  return content.meetings.find((m) => !s.meetingsDone[m.id]);
}

export type Lock = { locked: false } | { locked: true; reason: string };

/** Aturan buka pertemuan: urut, flashcard hari ini selesai, tidak sedang ditahan mode kembali, maks. 2 baru per hari. */
export function meetingLock(s: AppState, content: AppContent, m: Meeting, now: Date = new Date()): Lock {
  if (s.meetingsDone[m.id]) return { locked: false };
  const idx = content.meetings.findIndex((x) => x.id === m.id);
  const prev = idx > 0 ? content.meetings[idx - 1] : undefined;
  if (prev && !s.meetingsDone[prev.id]) return { locked: true, reason: 'Selesaikan pertemuan sebelumnya' };
  if (ENV.skipWait) return { locked: false }; // versi demo: tidak perlu menunggu besok
  const fc = flashStatus(s, content, now);
  if (fc.kind === 'todo') return { locked: true, reason: 'Selesaikan flashcard dulu: ulang yang lama, baru belajar yang baru' };
  if (fc.kind === 'done' && fc.hold) {
    return {
      locked: true,
      reason: `Mode kembali pelan-pelan: materi baru dibuka lagi setelah kartu tertunda tinggal ${MATERIAL_HOLD_LIMIT} atau kurang. Sisa ${fc.remaining} kartu dicicil besok`,
    };
  }
  if (meetingsDoneToday(s, now) >= MAX_NEW_PER_DAY) return { locked: true, reason: `Batas ${MAX_NEW_PER_DAY} pertemuan baru hari ini` };
  return { locked: false };
}

/** Porsi kartu sebuah pertemuan yang sudah dikuasai (0..1). */
export function meetingMastery(s: AppState, content: AppContent, meetingId: string): number {
  const ids = cardIdsForMeeting(content, meetingId);
  if (ids.length === 0) return 0;
  return ids.filter((id) => s.cards[id] && isMastered(s.cards[id])).length / ids.length;
}

// ---------- cerita ----------
export function availableStories(s: AppState, content: AppContent): Story[] {
  return content.stories.filter((st) => !!s.meetingsDone[st.unlockAfterMeetingId]);
}

export function nextUnreadStory(s: AppState, content: AppContent): Story | undefined {
  return availableStories(s, content).find((st) => !s.storiesDone[st.id]);
}

/** Tahap bantuan cerita: otomatis dari lama belajar, atau diatur manual. */
export function helpLevel(s: AppState, now: Date = new Date()): HelpLevel {
  if (s.profile.helpMode !== 'auto') return s.profile.helpMode;
  const days = daysBetween(new Date(s.profile.startedAt), now);
  if (days < 28) return 1;
  if (days < 90) return 2;
  return 3;
}

// ---------- ujian ----------
export function daysToExam(s: AppState, now: Date = new Date()): number | null {
  if (!s.profile.examDate) return null;
  return daysBetween(now, parseDayKey(s.profile.examDate));
}

export function questionSetsFor(content: AppContent, exam: ExamType): QuestionSet[] {
  return content.questionSets.filter((q) => q.exam === exam);
}

export function canStartSimulation(s: AppState): boolean {
  return s.profile.premium || s.attempts.length < FREE_SIMULATIONS;
}

// ---------- aktivitas ----------
export function todayMinutes(s: AppState, now: Date = new Date()): number {
  return Math.floor((s.activity[dayKey(now)]?.seconds ?? 0) / 60);
}

function isActiveDay(s: AppState, key: string): boolean {
  const a = s.activity[key];
  return !!a && (a.seconds >= ACTIVE_MIN_SECONDS || a.reviews > 0);
}

/** Hari berturut-turut aktif. Hari ini yang belum belajar tidak memutus streak. */
export function streak(s: AppState, now: Date = new Date()): number {
  let d = isActiveDay(s, dayKey(now)) ? now : addDays(now, -1);
  let n = 0;
  while (isActiveDay(s, dayKey(d))) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

/** Jumlah hari aktif dalam 7 hari terakhir (indikator hipotesis H2: >= 5 dari 7). */
export function activeDaysLast7(s: AppState, now: Date = new Date()): number {
  return lastDays(7, now).filter((k) => isActiveDay(s, k)).length;
}

// ---------- langkah berikutnya (kartu di Beranda) ----------
export type NextStep =
  | { kind: 'flashcard'; plan: FlashPlan; minutes: number }
  | { kind: 'meeting'; meeting: Meeting }
  | { kind: 'story'; story: Story }
  | { kind: 'done'; lockedMeeting?: Meeting; reason?: string };

/** Siklus harian: flashcard dulu → materi baru → cerita → selesai. */
export function nextStep(s: AppState, content: AppContent, now: Date = new Date()): NextStep {
  const fc = flashStatus(s, content, now);
  if (fc.kind === 'todo') return { kind: 'flashcard', plan: fc.plan, minutes: fc.minutes };
  const m = nextMeeting(s, content);
  if (m) {
    const lock = meetingLock(s, content, m, now);
    if (!lock.locked) return { kind: 'meeting', meeting: m };
    const story = nextUnreadStory(s, content);
    if (story) return { kind: 'story', story };
    return { kind: 'done', lockedMeeting: m, reason: lock.reason };
  }
  const story = nextUnreadStory(s, content);
  if (story) return { kind: 'story', story };
  return { kind: 'done' };
}

// ---------- tampilan APK (Beranda, Progres) ----------

/** Sisa slot pertemuan baru hari ini (APK: "2 SLOT MATERI TERSISA"). */
export function materialSlotsLeft(s: AppState, now: Date = new Date()): number {
  if (ENV.skipWait) return MAX_NEW_PER_DAY; // versi demo: slot tidak pernah habis
  return Math.max(0, MAX_NEW_PER_DAY - meetingsDoneToday(s, now));
}

/**
 * Cincin target harian di kartu navy (APK: 0/2).
 * 1 = flashcard hari ini selesai (atau belum ada kartu sama sekali tidak dihitung),
 * 1 = minimal satu pertemuan baru selesai hari ini.
 */
export function dailyRing(s: AppState, content: AppContent, now: Date = new Date()): { done: number; max: 2 } {
  const hasCards = Object.keys(s.cards).length > 0;
  const fc = hasCards && flashStatus(s, content, now).kind !== 'todo' ? 1 : 0;
  return { done: fc + (meetingsDoneToday(s, now) > 0 ? 1 : 0), max: 2 };
}

/** Cerita yang terbuka setelah pertemuan ini (judul "Cerita: …" di Peta belajar). */
export function storyForMeeting(content: AppContent, meetingId: string): Story | undefined {
  return content.stories.find((st) => st.unlockAfterMeetingId === meetingId);
}

/**
 * Pertemuan yang ditampilkan di "SESI HARI INI".
 * Jika pertemuan selesai hari ini tetapi ceritanya belum dibaca → tetap pertemuan itu
 * (langkah 1 ✓, langkah 2 = baca cerita). Selain itu → pertemuan berikutnya.
 */
export function sessionMeeting(s: AppState, content: AppContent, now: Date = new Date()): Meeting | undefined {
  const today = dayKey(now);
  const doneToday = content.meetings.filter((m) => s.meetingsDone[m.id] === today);
  for (const m of doneToday.reverse()) {
    const st = storyForMeeting(content, m.id);
    if (st && !s.storiesDone[st.id]) return m;
  }
  return nextMeeting(s, content);
}

/** Streak terpanjang yang pernah dicapai. */
export function bestStreak(s: AppState, now: Date = new Date()): number {
  const keys = Object.keys(s.activity).filter((k) => isActiveDay(s, k)).sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const k of keys) {
    run = prev && dayKey(addDays(parseDayKey(prev), 1)) === k ? run + 1 : 1;
    best = Math.max(best, run);
    prev = k;
  }
  return Math.max(best, streak(s, now));
}

export type CardLevel = 'mature' | 'learning' | 'none';

/** Tingkat satu kartu: dikuasai (stability ≥ 21 hari) / sedang dipelajari / belum ada. */
export function cardLevel(s: AppState, cardId: string): CardLevel {
  const c = s.cards[cardId];
  if (!c) return 'none';
  return isMastered(c) ? 'mature' : 'learning';
}

/** Jumlah kartu sedang dipelajari & dikuasai (kotak statistik Progres). */
export function cardLevelCounts(s: AppState): { learning: number; mature: number } {
  const all = Object.values(s.cards);
  const mature = all.filter(isMastered).length;
  return { learning: all.length - mature, mature };
}

export type CategoryProgress = { key: string; label: string; total: number; learning: number; mature: number };

/** Progres per kategori kartu (Hiragana, Katakana, Kanji, Kosakata). Total = semua kartu di konten. */
export function categoryProgress(s: AppState, content: AppContent): CategoryProgress[] {
  const cats: Record<string, CategoryProgress> = {
    hiragana: { key: 'hiragana', label: 'Hiragana', total: 0, learning: 0, mature: 0 },
    katakana: { key: 'katakana', label: 'Katakana', total: 0, learning: 0, mature: 0 },
    kanji: { key: 'kanji', label: 'Kanji', total: 0, learning: 0, mature: 0 },
    kata: { key: 'kata', label: 'Kosakata', total: 0, learning: 0, mature: 0 },
  };
  const add = (cat: CategoryProgress, cardId: string) => {
    cat.total++;
    const lv = cardLevel(s, cardId);
    if (lv === 'mature') cat.mature++;
    if (lv === 'learning') cat.learning++;
  };
  for (const m of content.meetings) {
    for (const kid of m.kanaIds) {
      const k = content.kana[kid];
      if (k) add(cats[k.script], `kana:${kid}`);
    }
    for (const wid of m.wordIds) if (content.words[wid]) add(cats.kata, `word:${wid}`);
  }
  return Object.values(cats).filter((c) => c.total > 0);
}

/** Jumlah kartu dinilai per hari, 7 hari terakhir (grafik batang Progres). */
export function reviewsLast7(s: AppState, now: Date = new Date()): { key: string; reviews: number }[] {
  return lastDays(7, now).map((key) => ({ key, reviews: s.activity[key]?.reviews ?? 0 }));
}

/** Tingkat satu huruf berdasarkan karakternya (grid hiragana/katakana di Progres). */
export function charLevel(s: AppState, content: AppContent, char: string): CardLevel {
  const k = Object.values(content.kana).find((x) => x.char === char);
  return k ? cardLevel(s, `kana:${k.id}`) : 'none';
}

// ---------- ringkasan Progres (v4.6) ----------
export type WeekSummary = {
  minutes: number;      // total menit belajar 7 hari terakhir
  activeDays: number;   // hari aktif dari 7
  reviews: number;      // total kartu dinilai 7 hari terakhir
};

/** Ringkasan "Minggu ini" di tab Progres. */
export function weekSummary(s: AppState, now: Date = new Date()): WeekSummary {
  const keys = lastDays(7, now);
  const seconds = keys.reduce((n, k) => n + (s.activity[k]?.seconds ?? 0), 0);
  const reviews = keys.reduce((n, k) => n + (s.activity[k]?.reviews ?? 0), 0);
  return { minutes: Math.round(seconds / 60), activeDays: activeDaysLast7(s, now), reviews };
}

export type Journey = {
  meetingsDone: number;
  meetingsTotal: number;
  storiesDone: number;
  storiesTotal: number;
  simulations: number;
};

/** Perjalanan belajar: pertemuan, cerita, dan simulasi yang sudah dikerjakan. */
export function journey(s: AppState, content: AppContent): Journey {
  return {
    meetingsDone: content.meetings.filter((m) => !!s.meetingsDone[m.id]).length,
    meetingsTotal: content.meetings.length,
    storiesDone: content.stories.filter((st) => !!s.storiesDone[st.id]).length,
    storiesTotal: content.stories.length,
    simulations: s.attempts.length,
  };
}

/** Bagian simulasi dengan persentase benar terendah (analisis kelemahan, premium). */
export function weakestSection(s: AppState): { name: string; correct: number; total: number } | null {
  const last = s.attempts[0];
  if (!last) return null;
  const secs = last.perSection.filter((x) => x.total > 0);
  if (secs.length === 0) return null;
  return secs.reduce((a, b) => (b.correct / b.total < a.correct / a.total ? b : a));
}