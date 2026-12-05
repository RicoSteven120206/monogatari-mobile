import { cardFace, cardIdsForMeeting } from '@/lib/cards';
import { addDays, dayKey, daysBetween, lastDays, parseDayKey, startOfDay } from '@/lib/date';
import { isDue, isMastered } from '@/lib/fsrs';
import type { AppContent, ExamType, Meeting, QuestionSet, Story } from '@/types/content';
import type { AppState, HelpLevel } from './types';

export const MAX_NEW_PER_DAY = 2;
export const BACKLOG_OVERDUE = 30;
export const BACKLOG_DUE = 90;
export const BACKLOG_SESSION = 20;
export const BACKLOG_EXTRA = 10;
export const FREE_SIMULATIONS = 1;
export const ACTIVE_MIN_SECONDS = 60; // dihitung "aktif" jika belajar >= 1 menit atau menilai kartu

// ---------- kartu ----------
/**
 * Id kartu yang jatuh tempo, urut dari yang paling mendesak.
 * Kartu yang kontennya sudah dihapus admin dilewati.
 */
export function dueCardIds(s: AppState, content: AppContent, now: Date = new Date()): string[] {
  return Object.entries(s.cards)
    .filter(([id, c]) => isDue(c, now) && cardFace(content, id) !== null)
    .sort((a, b) => new Date(a[1].due).getTime() - new Date(b[1].due).getTime())
    .map(([id]) => id);
}

export function overdueCount(s: AppState, content: AppContent, now: Date = new Date()): number {
  const today = startOfDay(now).getTime();
  return dueCardIds(s, content, now).filter((id) => new Date(s.cards[id].due).getTime() < today).length;
}

export function isBacklog(s: AppState, content: AppContent, now: Date = new Date()): boolean {
  return overdueCount(s, content, now) > BACKLOG_OVERDUE || dueCardIds(s, content, now).length > BACKLOG_DUE;
}

/** Antrean sesi flashcard: semua kartu jatuh tempo, atau 20 kartu jika mode backlog. */
export function sessionQueue(s: AppState, content: AppContent, now: Date = new Date()): string[] {
  const due = dueCardIds(s, content, now);
  return isBacklog(s, content, now) ? due.slice(0, BACKLOG_SESSION) : due;
}

export function masteredCount(s: AppState): number {
  return Object.values(s.cards).filter(isMastered).length;
}

// ---------- pertemuan ----------
export function meetingsDoneToday(s: AppState, now: Date = new Date()): number {
  const k = dayKey(now);
  return Object.values(s.meetingsDone).filter((d) => d === k).length;
}

export function nextMeeting(s: AppState, content: AppContent): Meeting | undefined {
  return content.meetings.find((m) => !s.meetingsDone[m.id]);
}

export type Lock = { locked: false } | { locked: true; reason: string };

/** Aturan buka pertemuan: urut, flashcard hari ini selesai, maks. 2 baru per hari. */
export function meetingLock(s: AppState, content: AppContent, m: Meeting, now: Date = new Date()): Lock {
  if (s.meetingsDone[m.id]) return { locked: false };
  const idx = content.meetings.findIndex((x) => x.id === m.id);
  const prev = idx > 0 ? content.meetings[idx - 1] : undefined;
  if (prev && !s.meetingsDone[prev.id]) return { locked: true, reason: 'Selesaikan pertemuan sebelumnya' };
  if (dueCardIds(s, content, now).length > 0) return { locked: true, reason: 'Terbuka setelah flashcard hari ini' };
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
  | { kind: 'flashcard'; due: number }
  | { kind: 'meeting'; meeting: Meeting }
  | { kind: 'story'; story: Story }
  | { kind: 'done'; lockedMeeting?: Meeting; reason?: string };

/** Siklus harian: flashcard dulu → materi baru → cerita → selesai. */
export function nextStep(s: AppState, content: AppContent, now: Date = new Date()): NextStep {
  const due = dueCardIds(s, content, now).length;
  if (due > 0) return { kind: 'flashcard', due };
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