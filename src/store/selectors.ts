// ATURAN BELAJAR Monogatari, dalam bentuk fungsi murni (state + konten → hasil).
// Jika aturan berubah, cukup ubah file ini (dan src/lib/flashQueue.ts untuk flashcard).
//
// v6:
// - HARI PERTAMA (tutorial flashcard belum dilihat): materi + latihan → cerita + latihan →
//   kenalan flashcard (tutorial) → flashcard. Pertemuan berikutnya baru terbuka setelah itu.
// - HARI BERIKUTNYA: flashcard hari ini wajib selesai dulu sebelum materi (flashcard tampil paling atas).
// - SETIAP PERTEMUAN BARU: jika ada pertemuan yang selesai setelah sesi flashcard terakhir,
//   flashcard (kartu dari pertemuan itu) diselesaikan dulu.
// - ENERGI: membuka 1 pertemuan baru = 1 energi. Gratis 2 energi/hari (isi ulang tiap hari),
//   Premium (langganan / trial) tanpa batas. Mini tes tidak memakai energi.
// - flashcard: minimal 15 kartu, maksimal 20 kartu/hari (v7, lihat flashQueue.ts)
// - mode kembali: materi baru ditahan sampai sisa kartu tertunda <= 15
// - tahap bantuan: < 28 hari = 1, < 90 hari = 2, selebihnya = 3
// - simulasi lengkap gratis 1 kali, lalu 1 tiket = 1 kali simulasi; premium tanpa batas (v6.1)
// - v6.1: ENERGI DI-HOLD (ENERGY_ENABLED = false di config/pricing.ts) → pertemuan tidak memakai energi
// - v6.1: SATU PERTEMUAN = materi dasar → cerita → latihan (lihat meetingStage)
// - VERSI DEMO (ENV.skipWait): hanya penahanan "mode kembali" yang dilewati supaya bisa dicoba tanpa
//   menunggu besok. Flashcard wajib dulu, aturan hari pertama, dan energi TETAP berlaku;
//   energi bisa diisi ulang lewat Pengaturan → Alat demo atau tombol di layar energi.
//
// v7 (revisi materi):
// - FLASHCARD MULAI HARI BERIKUTNYA: kartu yang dibuat / dinilai hari ini baru muncul besok
//   (lihat touchedToday di flashQueue.ts). Hari pertama = tanpa flashcard, tanpa tutorial.
// - Mulai hari kedua: flashcard interaktif hari ini wajib selesai dulu (SATU KALI di awal hari),
//   tidak lagi diulang setelah setiap pertemuan.
// - TARGET & BATAS 3 PERTEMUAN PER HARI (MEETINGS_PER_DAY). Mini tes dihitung 1 pertemuan.

import { ENV } from '@/config/env';
import { ENERGY_ENABLED, FREE_ENERGY_PER_DAY, FREE_SIMULATIONS } from '@/config/pricing';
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

export { FREE_SIMULATIONS };

/** v7: target sekaligus batas pertemuan per hari (mini tes dihitung 1 pertemuan). */
export const MEETINGS_PER_DAY = 3;
export const ACTIVE_MIN_SECONDS = 60; // dihitung "aktif" jika belajar >= 1 menit atau menilai kartu

// ---------- premium (v6) ----------
/** Premium efektif: dari server (profile.premium) ATAU trial/pembelian di HP yang masih berlaku. */
export function isPremium(s: AppState, now: Date = new Date()): boolean {
  const serverOk = s.profile.premium && (!s.profile.premiumUntil || new Date(s.profile.premiumUntil) > now);
  const localOk = !!s.entitlements.localPremiumUntil && new Date(s.entitlements.localPremiumUntil) > now;
  return serverOk || localOk;
}

/** Tanggal berakhir premium yang paling lama (untuk ditampilkan), atau null. */
export function premiumUntil(s: AppState, now: Date = new Date()): string | null {
  const dates = [s.profile.premium ? s.profile.premiumUntil : null, s.entitlements.localPremiumUntil]
    .filter((d): d is string => !!d && new Date(d) > now)
    .sort();
  return dates.length ? dates[dates.length - 1] : null;
}

/** Trial sedang berjalan (bukan langganan). */
export function onTrial(s: AppState, now: Date = new Date()): boolean {
  return s.entitlements.localPlan === 'trial' && !!s.entitlements.localPremiumUntil && new Date(s.entitlements.localPremiumUntil) > now && !s.profile.premium;
}

export function canStartTrial(s: AppState): boolean {
  return !s.entitlements.trialUsed && !isPremium(s);
}

// ---------- energi (v6) ----------
/** Energi maksimal hari ini untuk pengguna gratis (termasuk bonus alat demo). */
export function energyMax(s: AppState, now: Date = new Date()): number {
  return FREE_ENERGY_PER_DAY + (s.energyBonus[dayKey(now)] ?? 0);
}

/** Energi yang sudah dipakai hari ini. */
export function energyUsedToday(s: AppState, now: Date = new Date()): number {
  const k = dayKey(now);
  return Object.values(s.unlocked).filter((u) => u.paid && u.day === k).length;
}

/** Sisa energi hari ini. Premium (atau energi di-hold) = Infinity. */
export function energyLeft(s: AppState, now: Date = new Date()): number {
  if (!ENERGY_ENABLED || isPremium(s, now)) return Infinity;
  return Math.max(0, energyMax(s, now) - energyUsedToday(s, now));
}

/** Pertemuan ini perlu dibuka dengan energi (materi baru yang belum pernah dibuka). */
export function needsUnlock(s: AppState, m: Meeting): boolean {
  return ENERGY_ENABLED && m.kind === 'materi' && !s.meetingsDone[m.id] && !s.unlocked[m.id];
}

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
 * - belum selesai hari ini: rencana lengkap (min. 15, maks. 20)
 * - sudah selesai, hari normal: hanya kartu yang jatuh tempo lagi (tanpa tambahan)
 * - sudah selesai, mode kembali: kosong (batas 20 kartu per hari)
 */
export function sessionQueue(s: AppState, content: AppContent, now: Date = new Date()): { plan: FlashPlan; ids: string[] } {
  const plan = flashPlan(s, content, now);
  if (!flashcardDoneToday(s, now)) return { plan, ids: plan.sessionIds };
  return { plan, ids: plan.mode === 'comeback' ? [] : plan.dueIds };
}

/**
 * v7 — hari pertama belajar: belum ada pertemuan yang selesai SEBELUM hari ini.
 * Di hari pertama tidak ada flashcard; kartu dari latihan hari ini baru muncul besok.
 */
export function isFirstDayFlow(s: AppState, now: Date = new Date()): boolean {
  const today = dayKey(now);
  return !Object.values(s.meetingsDone).some((d) => d < today);
}

/**
 * v7: tidak dipakai lagi — flashcard cukup SATU KALI di awal hari, tidak diulang setelah setiap pertemuan.
 * Tetap diekspor (selalu false) supaya layar lama tidak rusak.
 */
export function flashcardOwed(_s: AppState, _content: AppContent, _now: Date = new Date()): boolean {
  return false;
}

/** v7: tidak ada lagi "Kenalan dengan flashcard" di hari pertama. Selalu false. */
export function firstFlashcardReady(_s: AppState, _content: AppContent): boolean {
  return false;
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

/** Sisa pertemuan yang masih boleh diselesaikan hari ini (0..3). */
export function meetingsLeftToday(s: AppState, now: Date = new Date()): number {
  return Math.max(0, MEETINGS_PER_DAY - meetingsDoneToday(s, now));
}

/**
 * v7 — daftar pertemuan "hari ini": yang sudah selesai hari ini + pertemuan berikutnya,
 * sampai 3 pertemuan (atau lebih jika sudah lebih dari 3 selesai hari ini, mis. data lama).
 */
export function todayMeetings(s: AppState, content: AppContent, now: Date = new Date()): Meeting[] {
  const today = dayKey(now);
  const doneToday = content.meetings.filter((m) => s.meetingsDone[m.id] === today);
  const upcoming = content.meetings.filter((m) => !s.meetingsDone[m.id]);
  const room = Math.max(0, MEETINGS_PER_DAY - doneToday.length);
  return [...doneToday, ...upcoming.slice(0, room)];
}

/**
 * Aturan buka pertemuan (v7), berurutan:
 *  1. sudah selesai / sudah pernah dibuka / sudah dimulai (materi dasar dibaca) → terbuka
 *  2. pertemuan sebelumnya harus selesai
 *  3. batas 3 pertemuan per hari
 *  4. mulai hari kedua: flashcard hari ini wajib selesai dulu; (bukan demo) mode kembali bisa menahan materi
 *  5. energi (jika aktif): gratis 2/hari, premium tanpa batas (mini tes tidak memakai energi)
 */
export function meetingLock(s: AppState, content: AppContent, m: Meeting, now: Date = new Date()): Lock {
  if (s.meetingsDone[m.id] || s.unlocked[m.id] || s.basicsDone[m.id]) return { locked: false };
  const idx = content.meetings.findIndex((x) => x.id === m.id);
  const prev = idx > 0 ? content.meetings[idx - 1] : undefined;
  if (prev && !s.meetingsDone[prev.id]) return { locked: true, reason: 'Selesaikan pertemuan sebelumnya' };

  if (meetingsDoneToday(s, now) >= MEETINGS_PER_DAY) {
    return {
      locked: true,
      reason: `Target hari ini sudah tercapai: ${MEETINGS_PER_DAY} pertemuan. Pertemuan berikutnya terbuka besok, setelah flashcard`,
    };
  }

  const fc = flashStatus(s, content, now);
  if (fc.kind === 'todo') return { locked: true, reason: 'Selesaikan flashcard hari ini dulu: ulang yang lama, baru belajar yang baru' };
  if (!ENV.skipWait) {
    if (fc.kind === 'done' && fc.hold) {
      return {
        locked: true,
        reason: `Mode kembali pelan-pelan: materi baru dibuka lagi setelah kartu tertunda tinggal ${MATERIAL_HOLD_LIMIT} atau kurang. Sisa ${fc.remaining} kartu dicicil besok`,
      };
    }
  }

  if (ENERGY_ENABLED && m.kind === 'materi' && energyLeft(s, now) <= 0) {
    return {
      locked: true,
      reason: `Energi habis (${energyMax(s, now)}/${energyMax(s, now)} terpakai hari ini). Besok terisi lagi, atau buka tanpa batas dengan Premium`,
    };
  }
  return { locked: false };
}

/** true jika kunci pertemuan karena energi habis (untuk menampilkan tombol Premium). */
export function lockedByEnergy(s: AppState, content: AppContent, m: Meeting, now: Date = new Date()): boolean {
  const l = meetingLock(s, content, m, now);
  return l.locked && l.reason.startsWith('Energi habis');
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

/** Percobaan tryout per jenis dari versi v6 (sudah dihapus) — tidak dihitung sebagai simulasi lengkap. */
export const TRYOUT_PREFIX = 'tryout-';

/** Percobaan simulasi LENGKAP. */
export function fullAttempts(s: AppState) {
  return s.attempts.filter((a) => !a.questionSetId.startsWith(TRYOUT_PREFIX));
}

/** Sisa simulasi gratis (0 atau 1). */
export function freeSimulationsLeft(s: AppState): number {
  return Math.max(0, FREE_SIMULATIONS - fullAttempts(s).length);
}

/**
 * v6.1 — hak memulai Simulasi lengkap:
 *  'premium' = langganan / trial → tanpa batas
 *  'free'    = jatah gratis masih ada
 *  'ticket'  = punya tiket (1 tiket terpakai saat menekan Mulai)
 *  'none'    = perlu beli tiket atau Premium
 */
export type SimulationAccess = 'premium' | 'free' | 'ticket' | 'none';

export function simulationAccess(s: AppState, now: Date = new Date()): SimulationAccess {
  if (isPremium(s, now)) return 'premium';
  if (freeSimulationsLeft(s) > 0) return 'free';
  return s.entitlements.tickets > 0 ? 'ticket' : 'none';
}

export function canStartSimulation(s: AppState, now: Date = new Date()): boolean {
  return simulationAccess(s, now) !== 'none';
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

/** Siklus harian: flashcard dulu → materi baru → cerita → selesai. Hari pertama: materi → cerita → flashcard. */
export function nextStep(s: AppState, content: AppContent, now: Date = new Date()): NextStep {
  const fc = flashStatus(s, content, now);
  const firstDay = isFirstDayFlow(s);
  if (!firstDay && fc.kind === 'todo') return { kind: 'flashcard', plan: fc.plan, minutes: fc.minutes };
  const m = nextMeeting(s, content);
  if (m) {
    const lock = meetingLock(s, content, m, now);
    if (!lock.locked) return { kind: 'meeting', meeting: m };
    const story = nextUnreadStory(s, content);
    if (story) return { kind: 'story', story };
    if (firstDay && fc.kind === 'todo') return { kind: 'flashcard', plan: fc.plan, minutes: fc.minutes };
    return { kind: 'done', lockedMeeting: m, reason: lock.reason };
  }
  const story = nextUnreadStory(s, content);
  if (story) return { kind: 'story', story };
  return { kind: 'done' };
}

// ---------- tampilan APK (Beranda, Progres) ----------

/** v7: cincin target harian = flashcard (jika ada hari ini) + 3 pertemuan. */
export function dailyRing(s: AppState, content: AppContent, now: Date = new Date()): { done: number; max: number } {
  const fc = flashStatus(s, content, now);
  const fcCounts = fc.kind !== 'none' || flashcardDoneToday(s, now);
  const fcDone = fcCounts && fc.kind !== 'todo' ? 1 : 0;
  const meetings = Math.min(MEETINGS_PER_DAY, meetingsDoneToday(s, now));
  return { done: fcDone + meetings, max: MEETINGS_PER_DAY + (fcCounts ? 1 : 0) };
}

/** Cerita yang terbuka setelah pertemuan ini (judul "Cerita: …" di Peta belajar). */
export function storyForMeeting(content: AppContent, meetingId: string): Story | undefined {
  return content.stories.find((st) => st.unlockAfterMeetingId === meetingId);
}

/**
 * v6.1 — tahap sebuah pertemuan materi: materi dasar → cerita → latihan → selesai.
 * Pertemuan tanpa cerita: materi dasar → latihan. Mini tes: langsung 'latihan'.
 */
export type MeetingStage = 'materi' | 'cerita' | 'latihan' | 'selesai';

export function meetingStage(s: AppState, content: AppContent, m: Meeting): MeetingStage {
  if (s.meetingsDone[m.id]) return 'selesai';
  if (m.kind === 'tes') return 'latihan';
  if (!s.basicsDone[m.id]) return 'materi';
  const st = storyForMeeting(content, m.id);
  if (st && !s.storiesDone[st.id]) return 'cerita';
  return 'latihan';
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
  const last = fullAttempts(s)[0];
  if (!last) return null;
  const secs = last.perSection.filter((x) => x.total > 0);
  if (secs.length === 0) return null;
  return secs.reduce((a, b) => (b.correct / b.total < a.correct / a.total ? b : a));
}