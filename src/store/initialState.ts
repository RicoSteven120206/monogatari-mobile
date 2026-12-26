// Nilai awal state dan normalisasi data lama.
// Dipisah dari AppStore.tsx supaya bisa dipakai di tes tanpa React Native.

import type { AppState, Entitlements } from './types';

export function emptyEntitlements(): Entitlements {
  return {
    localPremiumUntil: null,
    localPlan: null,
    trialUsed: false,
    trialOffer: 'none',
    tickets: 0,
  };
}

/**
 * v6.1: tiket dulu disimpan per jenis tryout ({ dengar, kosakata, susun }).
 * Sekarang satu angka untuk Simulasi lengkap; tiket lama dijumlahkan supaya tidak hilang.
 */
function ticketCount(v: unknown): number {
  if (typeof v === 'number' && Number.isFinite(v)) return Math.max(0, Math.floor(v));
  if (v && typeof v === 'object') {
    return Object.values(v as Record<string, unknown>).reduce<number>((n, x) => n + (typeof x === 'number' && x > 0 ? Math.floor(x) : 0), 0);
  }
  return 0;
}

export function initialState(): AppState {
  return {
    schemaVersion: 4,
    profile: {
      onboarded: false,
      name: '',
      exam: 'JFT',
      examDate: null,
      dailyMinutes: 15,
      startedAt: new Date().toISOString(),
      helpMode: 'auto',
      premium: false,
      premiumUntil: null,
      sources: [],
      lpk: null,
      studyDays: ['Sen', 'Sel', 'Rab', 'Kam', 'Jum'],
      studyTime: '19.00',
      introDone: false,
    },
    cards: {},
    meetingsDone: {},
    storiesDone: {},
    activity: {},
    attempts: [],
    outbox: [],
    tutorialDone: false,
    entitlements: emptyEntitlements(),
    unlocked: {},
    energyBonus: {},
    lastMeetingAt: null,
    lastFlashcardAt: null,
    basicsDone: {},
    auth: { status: 'guest' },
    sync: { lastSyncedAt: null, lastError: null },
  };
}

/**
 * Gabungkan data tersimpan dengan nilai awal, supaya field baru tidak undefined.
 * Migrasi v3 → v4: tidak ada data yang diubah. Kartu lama belum punya `last_rating`
 * (dianggap kelompok "Bisa/sedang"), dan hari lama belum punya `fcDone`/`comeback`.
 * v6: field baru (entitlements, unlocked, energi) diisi nilai awal. Data lama yang sudah
 * menyelesaikan tutorial flashcard dianggap sudah lewat hari pertama.
 * v6.1: tiket per jenis → satu angka; basicsDone (materi dasar dibaca) diisi {}.
 */
export function normalize(saved: Partial<AppState>): AppState {
  const base = initialState();
  return {
    ...base,
    ...saved,
    schemaVersion: 4,
    profile: { ...base.profile, ...saved.profile },
    sync: { ...base.sync, ...saved.sync },
    entitlements: {
      ...base.entitlements,
      ...saved.entitlements,
      tickets: ticketCount(saved.entitlements?.tickets),
    },
    unlocked: saved.unlocked ?? {},
    energyBonus: saved.energyBonus ?? {},
    lastMeetingAt: saved.lastMeetingAt ?? null,
    lastFlashcardAt: saved.lastFlashcardAt ?? null,
    basicsDone: saved.basicsDone ?? {},
    auth: saved.auth ?? base.auth,
  };
}