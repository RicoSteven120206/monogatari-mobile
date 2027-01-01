// STATE utama aplikasi: profil, kartu, progres, riwayat simulasi, outbox, dan login.
//
// - Disimpan otomatis di HP (AsyncStorage; di web memakai localStorage).
// - Setiap perubahan penting dicatat sebagai event di `outbox` (dengan eventId unik),
//   lalu dikirim ke server oleh useSync().
// - Saat aplikasi dibuka, sesi login dipulihkan (restoreSession).
//
// Konten diambil dari ContentProvider, jadi <ContentProvider> harus membungkus <AppProvider>.

import { ENV } from '@/config/env';
import { PREMIUM_PLANS, TRIAL_DAYS, type PlanCode } from '@/config/pricing';
import { cardIdsForMeeting, missingCardIds } from '@/lib/cards';
import { dayKey } from '@/lib/date';
import type { AttemptResult } from '@/lib/exam';
import type { FlashMode } from '@/lib/flashQueue';
import { newStoredCard, reviewStoredCard, withHistory, type CardHistoryEntry, type Grade } from '@/lib/fsrs';
import { uuid } from '@/lib/id';
import type { MeResponse, ProfileDto } from '@/services/api/types';
import { onSessionExpired, restoreSession } from '@/services/auth/authService';
import { mergeProgress } from '@/services/sync/progressMapper';
import { createEvent, removeAccepted } from '@/services/sync/syncService';
import type { AppContent } from '@/types/content';
import type { OutboxEvent, OutboxEventType, SyncedProgress } from '@/types/progress';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState as RNAppState } from 'react-native';
import { useContentStore } from './ContentStore';
import { initialState, normalize } from './initialState';
import { isPremium } from './selectors';
import type { AppState, Attempt, AuthUser, Profile } from './types';

// ---------- konversi profil ↔ API ----------
export function profileToDto(p: Profile): ProfileDto {
  return {
    exam: p.exam,
    exam_date: p.examDate,
    daily_minutes: p.dailyMinutes,
    help_mode: p.helpMode,
    started_at: p.startedAt,
  };
}

function profileFromDto(d: ProfileDto): Partial<Profile> {
  return {
    onboarded: true,
    exam: d.exam,
    examDate: d.exam_date,
    dailyMinutes: d.daily_minutes,
    helpMode: d.help_mode,
    startedAt: d.started_at,
  };
}

// ---------- kartu yang hilang ----------
/**
 * Membuat kartu baru untuk setiap kata/huruf dari pertemuan yang sudah selesai tetapi belum
 * punya kartu (lihat missingCardIds). Tidak menambah event outbox: kartu baru belum punya
 * riwayat, dan server baru perlu tahu setelah kartu itu diulang.
 * Mengembalikan state yang sama jika tidak ada yang kurang (tidak memicu render ulang).
 */
function withMissingCards(s: AppState, content: AppContent): AppState {
  const missing = missingCardIds(content, s.cards, s.meetingsDone);
  if (missing.length === 0) return s;
  const cards = { ...s.cards };
  for (const id of missing) cards[id] = newStoredCard();
  return { ...s, cards };
}

// ---------- event helper ----------
const withEvent = (s: AppState, type: OutboxEventType, payload: Record<string, unknown>): OutboxEvent[] => [
  ...s.outbox,
  createEvent(type, payload),
];

// ---------- tipe context ----------
/** v8: cara menjawab yang disimpan ke riwayat indikator kartu. */
export type ReviewMeta = { ms: number; hints: number; from: CardHistoryEntry['from'] };

type Actions = {
  updateProfile: (p: Partial<Profile>) => void;
  completeMeeting: (meetingId: string) => void;
  /** Nilai kartu (FSRS). v8: meta = cara menjawab → disimpan di riwayat indikator kartu. */
  reviewCard: (cardId: string, grade: Grade, meta?: ReviewMeta) => void;
  startFlashcard: (mode: FlashMode) => void;
  finishFlashcard: () => void;
  addStudyTime: (seconds: number) => void;
  completeStory: (storyId: string) => void;
  saveAttempt: (result: AttemptResult) => Attempt;
  setTutorialDone: () => void;
  // --- v6: energi, trial, premium & tiket (dicatat di HP) ---
  /** Buka pertemuan baru. paid=true memakai 1 energi. */
  unlockMeeting: (meetingId: string, paid: boolean) => void;
  /** Alat demo: tambah energi hari ini. */
  refillEnergy: (amount?: number) => void;
  /** Dipanggil setelah berhasil membuat akun: pop up trial akan tampil di Beranda. */
  offerTrial: () => void;
  dismissTrialOffer: () => void;
  /** Mulai trial premium 7 hari (sekali saja). */
  startTrial: () => void;
  /** Aktifkan paket premium (pembelian simulasi). */
  activatePremium: (plan: PlanCode) => void;
  /** v6.1: tambah tiket Simulasi lengkap. */
  addTickets: (count?: number) => void;
  /** v6.1: pakai 1 tiket Simulasi lengkap. false jika tiket habis. */
  spendTicket: () => boolean;
  /** v6.1: materi dasar sebuah pertemuan selesai dibaca (langkah 1 dari materi → cerita → latihan). */
  markBasics: (meetingId: string) => void;
  // akun & sinkron (dipanggil oleh hooks)
  applySession: (me: MeResponse) => void;
  markSessionExpired: () => void;
  mergeRemoteProgress: (remote: SyncedProgress) => void;
  applySyncResult: (accepted: string[], error: string | null) => void;
  resetAll: () => Promise<void>;
};

export type AppCtx = { state: AppState; hydrated: boolean } & Actions;

const Ctx = createContext<AppCtx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const { content } = useContentStore();
  const contentRef = useRef(content);
  contentRef.current = content;

  const [state, setState] = useState<AppState>(initialState);
  const [hydrated, setHydrated] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  // ----- muat dari HP -----
  useEffect(() => {
    AsyncStorage.getItem(ENV.storageKey)
      .then((raw) => {
        if (raw) setState(normalize(JSON.parse(raw) as Partial<AppState>));
      })
      .catch((e) => console.warn('[store] gagal memuat data', e))
      .finally(() => setHydrated(true));
  }, []);

  // ----- simpan ke HP (ditunda 400 ms) + langsung saat aplikasi ke latar belakang -----
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveNow = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    AsyncStorage.setItem(ENV.storageKey, JSON.stringify(stateRef.current)).catch((e) =>
      console.warn('[store] gagal menyimpan', e),
    );
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(saveNow, 400);
  }, [state, hydrated, saveNow]);

  useEffect(() => {
    const sub = RNAppState.addEventListener('change', (s) => {
      if (s !== 'active' && hydrated) saveNow();
    });
    return () => sub.remove();
  }, [hydrated, saveNow]);

  // ----- aksi belajar -----
  const updateProfile = useCallback((p: Partial<Profile>) => {
    setState((s) => {
      const profile = { ...s.profile, ...p };
      return { ...s, profile, outbox: withEvent(s, 'profile', { ...profileToDto(profile), name: profile.name }) };
    });
  }, []);

  const completeMeeting = useCallback((meetingId: string) => {
    setState((s) => {
      if (s.meetingsDone[meetingId]) return s;
      const cards = { ...s.cards };
      for (const id of cardIdsForMeeting(contentRef.current, meetingId)) {
        if (!cards[id]) cards[id] = newStoredCard();
      }
      return {
        ...s,
        cards,
        meetingsDone: { ...s.meetingsDone, [meetingId]: dayKey() },
        lastMeetingAt: new Date().toISOString(),
        outbox: withEvent(s, 'meeting', { meeting_id: meetingId }),
      };
    });
  }, []);

  const reviewCard = useCallback((cardId: string, grade: Grade, meta?: ReviewMeta) => {
    setState((s) => {
      const card = s.cards[cardId];
      if (!card) return s;
      const scheduled = reviewStoredCard(card, grade, { premium: isPremium(s), examDate: s.profile.examDate });
      // v8: riwayat indikator ikut dibawa (toStored tidak menyalinnya)
      const next = meta
        ? withHistory(scheduled, { at: new Date().toISOString(), rating: grade, ms: Math.round(meta.ms), hints: meta.hints, from: meta.from }, card.history)
        : { ...scheduled, ...(card.history ? { history: card.history } : {}) };
      const k = dayKey();
      const day = s.activity[k] ?? { seconds: 0, reviews: 0 };
      return {
        ...s,
        cards: { ...s.cards, [cardId]: next },
        activity: { ...s.activity, [k]: { ...day, reviews: day.reviews + 1 } },
        // next.last_rating = grade → dipakai urutan prioritas (Lupa → Sulit → Bisa → Mudah)
        // riwayat indikator hanya disimpan di perangkat; server menerima kartu FSRS saja
        outbox: withEvent(s, 'review', { card_id: cardId, grade, card: scheduled }),
      };
    });
  }, []);

  // Mode kembali dicatat saat sesi dimulai, supaya mode tidak berubah di tengah hari.
  const startFlashcard = useCallback((mode: FlashMode) => {
    if (mode !== 'comeback') return;
    setState((s) => {
      const k = dayKey();
      const day = s.activity[k] ?? { seconds: 0, reviews: 0 };
      if (day.comeback) return s;
      return { ...s, activity: { ...s.activity, [k]: { ...day, comeback: true } } };
    });
  }, []);

  // Flashcard hari ini selesai → materi baru boleh dibuka (kecuali ditahan mode kembali).
  // v6: waktu selesai dicatat setiap sesi (aturan "flashcard dulu sebelum pertemuan berikutnya").
  const finishFlashcard = useCallback(() => {
    setState((s) => {
      const k = dayKey();
      const day = s.activity[k] ?? { seconds: 0, reviews: 0 };
      const lastFlashcardAt = new Date().toISOString();
      if (day.fcDone) return { ...s, lastFlashcardAt };
      const next = { ...day, fcDone: true };
      return {
        ...s,
        lastFlashcardAt,
        activity: { ...s.activity, [k]: next },
        outbox: withEvent(s, 'activity', {
          day: k,
          seconds: next.seconds,
          reviews: next.reviews,
          fc_done: true,
          comeback: !!next.comeback,
        }),
      };
    });
  }, []);

  const addStudyTime = useCallback((seconds: number) => {
    const sec = Math.round(seconds);
    if (sec <= 0) return;
    setState((s) => {
      const k = dayKey();
      const day = s.activity[k] ?? { seconds: 0, reviews: 0 };
      const next = { ...day, seconds: day.seconds + sec };
      // payload berisi TOTAL hari itu → server cukup menimpa (upsert) per hari
      return {
        ...s,
        activity: { ...s.activity, [k]: next },
        outbox: withEvent(s, 'activity', {
          day: k,
          seconds: next.seconds,
          reviews: next.reviews,
          fc_done: !!next.fcDone,
          comeback: !!next.comeback,
        }),
      };
    });
  }, []);

  const completeStory = useCallback((storyId: string) => {
    setState((s) => ({
      ...s,
      storiesDone: { ...s.storiesDone, [storyId]: s.storiesDone[storyId] ?? dayKey() },
      outbox: withEvent(s, 'story', { story_id: storyId }),
    }));
  }, []);

  const saveAttempt = useCallback((result: AttemptResult): Attempt => {
    const attempt: Attempt = { ...result, id: uuid(), at: new Date().toISOString() };
    setState((s) => ({
      ...s,
      attempts: [attempt, ...s.attempts],
      outbox: withEvent(s, 'attempt', {
        attempt_id: attempt.id,
        exam: attempt.exam,
        question_set_id: attempt.questionSetId,
        correct: attempt.correct,
        total: attempt.total,
        score: attempt.score,
        passed: attempt.passed,
        per_section: attempt.perSection,
        wrong_question_ids: attempt.wrongQuestionIds,
        answers: attempt.answers,
      }),
    }));
    return attempt;
  }, []);

  const setTutorialDone = useCallback(() => setState((s) => ({ ...s, tutorialDone: true })), []);

  // ----- v6: energi, trial, premium & tiket -----
  const unlockMeeting = useCallback((meetingId: string, paid: boolean) => {
    setState((s) => {
      if (s.unlocked[meetingId] || s.meetingsDone[meetingId]) return s;
      return { ...s, unlocked: { ...s.unlocked, [meetingId]: { day: dayKey(), paid } } };
    });
  }, []);

  const refillEnergy = useCallback((amount = 2) => {
    setState((s) => {
      const k = dayKey();
      return { ...s, energyBonus: { ...s.energyBonus, [k]: (s.energyBonus[k] ?? 0) + amount } };
    });
  }, []);

  const offerTrial = useCallback(() => {
    setState((s) =>
      s.entitlements.trialUsed || s.entitlements.trialOffer !== 'none'
        ? s
        : { ...s, entitlements: { ...s.entitlements, trialOffer: 'pending' } },
    );
  }, []);

  const dismissTrialOffer = useCallback(() => {
    setState((s) => ({ ...s, entitlements: { ...s.entitlements, trialOffer: 'shown' } }));
  }, []);

  const startTrial = useCallback(() => {
    setState((s) => {
      if (s.entitlements.trialUsed) return s;
      const until = new Date(Date.now() + TRIAL_DAYS * 86_400_000).toISOString();
      const cur = s.entitlements.localPremiumUntil;
      return {
        ...s,
        entitlements: {
          ...s.entitlements,
          trialUsed: true,
          trialOffer: 'shown',
          localPlan: 'trial',
          localPremiumUntil: cur && cur > until ? cur : until,
        },
      };
    });
  }, []);

  const activatePremium = useCallback((plan: PlanCode) => {
    setState((s) => {
      const months = PREMIUM_PLANS.find((p) => p.code === plan)?.months ?? 1;
      const cur = s.entitlements.localPremiumUntil;
      const base = cur && new Date(cur) > new Date() ? new Date(cur) : new Date();
      const until = new Date(base.getTime() + months * 30 * 86_400_000).toISOString();
      return {
        ...s,
        entitlements: { ...s.entitlements, localPlan: plan, localPremiumUntil: until, trialOffer: 'shown' },
      };
    });
  }, []);

  const addTickets = useCallback((count = 1) => {
    setState((s) => ({ ...s, entitlements: { ...s.entitlements, tickets: s.entitlements.tickets + count } }));
  }, []);

  const spendTicket = useCallback((): boolean => {
    if (stateRef.current.entitlements.tickets <= 0) return false;
    setState((s) => ({ ...s, entitlements: { ...s.entitlements, tickets: Math.max(0, s.entitlements.tickets - 1) } }));
    return true;
  }, []);

  const markBasics = useCallback((meetingId: string) => {
    setState((s) => (s.basicsDone[meetingId] ? s : { ...s, basicsDone: { ...s.basicsDone, [meetingId]: dayKey() } }));
  }, []);

  // ----- akun -----
  const applySession = useCallback((me: MeResponse) => {
    setState((s) => {
      const user: AuthUser = { id: me.user.id, name: me.user.name, email: me.user.email };
      const sub = me.subscription;
      let profile: Profile = {
        ...s.profile,
        name: s.profile.name || me.user.name,
        premium: sub.active,
        premiumUntil: sub.expires_at,
      };
      let outbox = s.outbox;
      if (me.profile) {
        // profil di server menang (misalnya login di HP baru)
        profile = { ...profile, ...profileFromDto(me.profile) };
      } else if (s.profile.onboarded) {
        // akun baru: kirim profil dari HP ke server
        outbox = withEvent(s, 'profile', { ...profileToDto(profile), name: profile.name });
      }
      return { ...s, profile, outbox, auth: { status: 'signed_in', user } };
    });
  }, []);

  const markSessionExpired = useCallback(() => {
    setState((s) => (s.auth.status === 'signed_in' ? { ...s, auth: { status: 'expired', user: s.auth.user } } : s));
  }, []);

  const mergeRemoteProgress = useCallback((remote: SyncedProgress) => {
    setState((s) => {
      const merged = mergeProgress({ cards: s.cards, meetingsDone: s.meetingsDone, storiesDone: s.storiesDone }, remote);
      // v4.6: progres dari server berhasil diambil = sudah tersinkron (dulu tidak dicatat)
      const sync = { lastSyncedAt: new Date().toISOString(), lastError: null };
      // pertemuan selesai dari server → buat kartu yang belum pernah diulang
      return withMissingCards({ ...s, ...merged, sync }, contentRef.current);
    });
  }, []);

  const applySyncResult = useCallback((accepted: string[], error: string | null) => {
    setState((s) => ({
      ...s,
      outbox: removeAccepted(s.outbox, accepted),
      sync: {
        lastSyncedAt: accepted.length > 0 || !error ? new Date().toISOString() : s.sync.lastSyncedAt,
        lastError: error,
      },
    }));
  }, []);

  const resetAll = useCallback(async () => {
    setState(initialState());
    await AsyncStorage.removeItem(ENV.storageKey).catch(() => {});
  }, []);

  // ----- lengkapi kartu saat data selesai dimuat / konten diperbarui admin -----
  useEffect(() => {
    if (!hydrated) return;
    setState((s) => withMissingCards(s, content));
  }, [hydrated, content]);

  // ----- pulihkan sesi saat aplikasi dibuka -----
  useEffect(() => {
    if (!hydrated) return;
    let alive = true;
    restoreSession().then((res) => {
      if (!alive) return;
      if (res.status === 'online') applySession(res.me);
      if (res.status === 'expired') markSessionExpired();
      // 'guest' dan 'offline': tidak ada yang diubah
    });
    const stop = onSessionExpired(markSessionExpired);
    return () => {
      alive = false;
      stop();
    };
  }, [hydrated, applySession, markSessionExpired]);

  const value = useMemo<AppCtx>(
    () => ({
      state,
      hydrated,
      updateProfile,
      completeMeeting,
      reviewCard,
      startFlashcard,
      finishFlashcard,
      addStudyTime,
      completeStory,
      saveAttempt,
      setTutorialDone,
      unlockMeeting,
      refillEnergy,
      offerTrial,
      dismissTrialOffer,
      startTrial,
      activatePremium,
      addTickets,
      spendTicket,
      markBasics,
      applySession,
      markSessionExpired,
      mergeRemoteProgress,
      applySyncResult,
      resetAll,
    }),
    [
      state,
      hydrated,
      updateProfile,
      completeMeeting,
      reviewCard,
      startFlashcard,
      finishFlashcard,
      addStudyTime,
      completeStory,
      saveAttempt,
      setTutorialDone,
      unlockMeeting,
      refillEnergy,
      offerTrial,
      dismissTrialOffer,
      startTrial,
      activatePremium,
      addTickets,
      spendTicket,
      markBasics,
      applySession,
      markSessionExpired,
      mergeRemoteProgress,
      applySyncResult,
      resetAll,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useApp harus dipakai di dalam <AppProvider>');
  return ctx;
}