import type { AttemptResult } from '@/lib/exam';
import type { ExamType } from '@/types/content';
import type { OutboxEvent, StoredCard } from '@/types/progress';

export type HelpLevel = 1 | 2 | 3;
export type DailyMinutes = 10 | 15 | 20;

export type Profile = {
  onboarded: boolean;
  name: string;
  exam: ExamType;
  examDate: string | null;         // "YYYY-MM-DD"
  dailyMinutes: DailyMinutes;
  startedAt: string;               // ISO, dasar tahap bantuan otomatis
  helpMode: 'auto' | HelpLevel;
  premium: boolean;                // dibaca dari server (subscription); offline memakai salinan terakhir
  premiumUntil: string | null;     // ISO
};

/** Satu percobaan simulasi yang sudah dinilai. */
export type Attempt = AttemptResult & {
  id: string;
  at: string;                      // ISO
};

export type DayActivity = {
  seconds: number;                 // lama belajar
  reviews: number;                 // jumlah kartu dinilai
  fcDone?: boolean;                // flashcard hari ini sudah selesai (v3)
  comeback?: boolean;              // sesi hari ini memakai mode kembali (maks. 30 kartu) (v3)
};

export type AuthUser = { id: string; name: string; email: string };

export type AuthState =
  | { status: 'guest' }                    // belum masuk; progres hanya di HP
  | { status: 'signed_in'; user: AuthUser }
  | { status: 'expired'; user: AuthUser }; // token ditolak; progres aman, perlu masuk lagi

export type SyncInfo = {
  lastSyncedAt: string | null;     // ISO
  lastError: string | null;        // pesan untuk pengguna
};

export type AppState = {
  schemaVersion: 4;
  profile: Profile;
  cards: Record<string, StoredCard>;     // id kartu → kartu
  meetingsDone: Record<string, string>;  // id pertemuan → "YYYY-MM-DD"
  storiesDone: Record<string, string>;   // id cerita → "YYYY-MM-DD"
  activity: Record<string, DayActivity>; // "YYYY-MM-DD" → aktivitas
  attempts: Attempt[];                   // terbaru di depan
  outbox: OutboxEvent[];                 // menunggu dikirim ke server
  tutorialDone: boolean;
  auth: AuthState;
  sync: SyncInfo;
};