// Bentuk STATE aplikasi yang disimpan di HP.
// Konten (huruf, kata, cerita, soal) TIDAK disimpan di sini, tetapi di ContentStore.

import type { PlanCode } from '@/config/pricing';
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
  // --- onboarding APK ---
  sources: string[];               // "Sekarang kamu belajar dari mana?" (boleh lebih dari satu)
  lpk: string | null;              // v6: nama LPK asal (opsional, diisi di onboarding / Pengaturan)
  studyDays: string[];             // hari belajar: "Sen" … "Min"
  studyTime: string | null;        // jam belajar: "06.00" | "12.00" | "19.00" | "21.00"
  introDone: boolean;              // intro 4 layar sudah dilihat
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

/**
 * v6: hak akses yang dicatat DI HP (trial, pembelian simulasi, tiket).
 * Premium dari server tetap di profile.premium; premium efektif = salah satunya aktif
 * (lihat isPremium di selectors.ts).
 */
export type Entitlements = {
  localPremiumUntil: string | null;       // ISO, dari trial / pembelian simulasi
  localPlan: PlanCode | 'trial' | null;   // paket terakhir yang diaktifkan di HP
  trialUsed: boolean;                     // trial 7 hari hanya sekali
  trialOffer: 'none' | 'pending' | 'shown'; // pending = pop up ditampilkan di Beranda
  tickets: number;                        // v6.1: sisa tiket Simulasi lengkap (1 tiket = 1 kali simulasi)
};

/** v6: pertemuan yang sudah dibuka (energi sudah dipakai, atau gratis karena premium). */
export type UnlockedMeeting = { day: string; paid: boolean };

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
  // --- v6 ---
  entitlements: Entitlements;
  unlocked: Record<string, UnlockedMeeting>; // id pertemuan → kapan dibuka
  energyBonus: Record<string, number>;       // "YYYY-MM-DD" → energi tambahan (alat demo)
  lastMeetingAt: string | null;              // ISO, pertemuan terakhir selesai
  lastFlashcardAt: string | null;            // ISO, sesi flashcard terakhir selesai
  basicsDone: Record<string, string>;        // v6.1: id pertemuan → "YYYY-MM-DD" materi dasar selesai dibaca
  auth: AuthState;
  sync: SyncInfo;
};