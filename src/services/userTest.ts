// v8 · Paket C — PENYIMPANAN & ATURAN LANGKAH MODE UJI COBA.
//
// Disimpan TERPISAH dari progres biasa (AsyncStorage key "monogatari:userTest:v1"):
//   { step, missed[], latihan:{benar,total}, flash:{benar,total}, startedAt, doneAt }
// - step     : langkah tertinggi yang sudah dibuka pengguna (1–8). Hanya bisa naik.
// - missed   : id kartu yang SALAH di latihan (ditandai "Salah di latihan" di layar pengenalan)
// - latihan / flash : hasil asli (benar dari total) untuk layar Selesai & Beranda
//
// Langkah 3–5 juga dibaca dari progres aplikasi (materi dasar, cerita, latihan Pertemuan 1),
// jadi muat ulang di tengah alur tetap membuka langkah yang benar (effectiveStep).
// "Ulangi demo" menghapus data ini + progres aplikasi → kembali ke langkah 1.

import { UT_MEETING_ID } from '@/config/userTest';
import { dayKey } from '@/lib/date';
import { storyForMeeting } from '@/store/selectors';
import type { AppState } from '@/store/types';
import type { AppContent } from '@/types/content';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Href } from 'expo-router';
import { useSyncExternalStore } from 'react';

export type UtScore = { benar: number; total: number };

export type UserTestData = {
  step: number;
  missed: string[];
  latihan: UtScore | null;
  flash: UtScore | null;
  startedAt: string | null;
  doneAt: string | null;
};

const KEY = 'monogatari:userTest:v1';
const EMPTY: UserTestData = { step: 1, missed: [], latihan: null, flash: null, startedAt: null, doneAt: null };

let current: UserTestData = EMPTY;
let ready = false;
let snapshot: { data: UserTestData; ready: boolean } = { data: current, ready };
const listeners = new Set<() => void>();

function emit() {
  snapshot = { data: current, ready };
  listeners.forEach((l) => l());
}

function save(next: UserTestData) {
  current = next;
  AsyncStorage.setItem(KEY, JSON.stringify(current)).catch(() => {});
  emit();
}

async function load() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    current = raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<UserTestData>) } : EMPTY;
  } catch {
    current = EMPTY;
  }
  ready = true;
  emit();
}
void load();

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

/** Data uji coba + status sudah dimuat dari penyimpanan. */
export function useUserTest(): { data: UserTestData; ready: boolean } {
  return useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => snapshot,
  );
}

export function getUserTest(): UserTestData {
  return current;
}

/** Buka langkah n (tidak pernah turun). */
export function reachStep(n: number) {
  if (n <= current.step) return;
  save({ ...current, step: n, startedAt: current.startedAt ?? new Date().toISOString() });
}

/** Simpan hasil latihan Pertemuan 1 dan kartu yang salah. Langkah 6 terbuka. */
export function saveLatihanResult(score: UtScore, missed: string[]) {
  save({ ...current, latihan: score, missed, step: Math.max(current.step, 6) });
}

/** Simpan hasil flashcard. Langkah 8 (selesai) terbuka. */
export function saveFlashResult(score: UtScore) {
  save({ ...current, flash: score, step: 8, doneAt: current.doneAt ?? new Date().toISOString() });
}

/** Hapus data uji coba (dipanggil "Ulangi demo" bersama resetAll()). */
export async function clearUserTest() {
  current = EMPTY;
  await AsyncStorage.removeItem(KEY).catch(() => {});
  emit();
}

/**
 * Langkah aktif = langkah tersimpan atau langkah dari progres aplikasi, mana yang lebih jauh.
 *   materi dasar m1 belum → 3 · cerita belum → 4 · latihan belum → 5 · pertemuan selesai → 6
 */
export function effectiveStep(data: UserTestData, s: AppState, content: AppContent): number {
  const stored = Math.max(1, Math.min(8, data.step));
  if (stored <= 2) return stored;
  const story = storyForMeeting(content, UT_MEETING_ID);
  let derived = 3;
  if (s.meetingsDone[UT_MEETING_ID]) derived = 6;
  else if (s.basicsDone[UT_MEETING_ID]) derived = story && !s.storiesDone[story.id] ? 4 : 5;
  return Math.max(stored, derived);
}

/** Alamat layar untuk langkah n. */
export function stepHref(n: number, content: AppContent): Href {
  const story = storyForMeeting(content, UT_MEETING_ID);
  switch (n) {
    case 1:
    case 2:
      return '/uji/intro';
    case 3:
      return { pathname: '/materi/[id]', params: { id: UT_MEETING_ID } };
    case 4:
      return story
        ? { pathname: '/cerita/[id]', params: { id: story.id, m: UT_MEETING_ID } }
        : { pathname: '/materi/[id]', params: { id: UT_MEETING_ID } };
    case 5:
      return { pathname: '/latihan/[id]', params: { id: UT_MEETING_ID, pertemuan: '1' } };
    case 6:
      return '/uji/kartu';
    case 7:
      return '/flashcard';
    default:
      return '/uji/selesai';
  }
}

/** Lama belajar (menit) sejak uji coba dimulai, dari catatan waktu belajar aplikasi. */
export function studyMinutes(s: AppState, startedAt: string | null): number {
  const from = startedAt ? dayKey(new Date(startedAt)) : '';
  const sec = Object.entries(s.activity)
    .filter(([day]) => !from || day >= from)
    .reduce((n, [, d]) => n + (d.seconds ?? 0), 0);
  return Math.max(1, Math.round(sec / 60));
}