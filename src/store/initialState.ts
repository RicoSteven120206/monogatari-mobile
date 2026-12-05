import type { AppState } from './types';

export function initialState(): AppState {
  return {
    schemaVersion: 3,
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
    },
    cards: {},
    meetingsDone: {},
    storiesDone: {},
    activity: {},
    attempts: [],
    outbox: [],
    tutorialDone: false,
    auth: { status: 'guest' },
    sync: { lastSyncedAt: null, lastError: null },
  };
}

/** Gabungkan data tersimpan dengan nilai awal, supaya field baru tidak undefined. */
export function normalize(saved: Partial<AppState>): AppState {
  const base = initialState();
  return {
    ...base,
    ...saved,
    schemaVersion: 3,
    profile: { ...base.profile, ...saved.profile },
    sync: { ...base.sync, ...saved.sync },
    auth: saved.auth ?? base.auth,
  };
}