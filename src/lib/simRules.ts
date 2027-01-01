// ATURAN SIMULASI (v7) — fungsi murni.
//   - Kuota harian (reset 00.00): Premium 3×/hari, selain Premium (gratis / tiket) 2×/hari.
//     Dihitung dari simulasi lengkap yang dikumpulkan hari ini + sesi aktif yang dimulai hari ini.
//   - Bagian (section): soal dikelompokkan per bagian. Navigasi hanya di dalam bagian aktif;
//     bagian yang sudah ditutup tidak bisa dibuka lagi.

import { SIM_DAILY_LIMIT_PREMIUM, SIM_DAILY_LIMIT_TICKET } from '@/config/pricing';
import type { SimSession } from '@/services/simSession';
import { fullAttempts, isPremium } from '@/store/selectors';
import type { AppState } from '@/store/types';
import type { QuestionSet } from '@/types/content';
import { dayKey } from './date';

/** Batas simulasi lengkap per hari untuk pengguna ini. */
export function simDailyLimit(s: AppState, now: Date = new Date()): number {
  return isPremium(s, now) ? SIM_DAILY_LIMIT_PREMIUM : SIM_DAILY_LIMIT_TICKET;
}

/** Simulasi lengkap yang sudah dipakai hari ini (dikumpulkan + sesi aktif yang dimulai hari ini). */
export function simsUsedToday(s: AppState, session: SimSession | null, now: Date = new Date()): number {
  const today = dayKey(now);
  const submitted = fullAttempts(s).filter((a) => dayKey(new Date(a.at)) === today).length;
  const active = session && dayKey(new Date(session.startedAt)) === today ? 1 : 0;
  return submitted + active;
}

export function simsLeftToday(s: AppState, session: SimSession | null, now: Date = new Date()): number {
  return Math.max(0, simDailyLimit(s, now) - simsUsedToday(s, session, now));
}

/** "6 jam 14 menit" sampai kuota di-reset (00.00). */
export function resetIn(now: Date = new Date()): string {
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const mins = Math.max(1, Math.round((midnight.getTime() - now.getTime()) / 60_000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h} jam ${m} menit` : `${m} menit`;
}

/** Indeks soal per bagian: sections[b] = daftar indeks soal di bagian b (urut). */
export function sectionIndexes(set: QuestionSet): number[][] {
  return set.sections.map((_, b) => set.questions.map((q, i) => (q.section === b ? i : -1)).filter((i) => i >= 0));
}

/** Nomor soal yang tampil ke pengguna (1..n) mengikuti urutan bagian. */
export function displayNumbers(set: QuestionSet): Record<number, number> {
  const out: Record<number, number> = {};
  let n = 1;
  for (const idxs of sectionIndexes(set)) for (const i of idxs) out[i] = n++;
  return out;
}

/** Sisa detik sampai batas waktu. */
export function secondsLeft(session: SimSession, now: number = Date.now()): number {
  return Math.max(0, Math.floor((new Date(session.deadline).getTime() - now) / 1000));
}