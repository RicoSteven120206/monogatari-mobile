// SESI SIMULASI AKTIF (v7) — disimpan di HP (AsyncStorage), terpisah dari AppStore.
//
// Tujuan:
//   - "1 simulasi dalam 1 waktu": selama ada sesi aktif, paket lain tidak bisa dimulai.
//   - Simulasi bisa dilanjutkan setelah aplikasi ditutup; waktu TETAP berjalan (seperti ujian asli),
//     karena yang disimpan adalah batas waktu (deadline), bukan sisa detik.
//   - Bagian yang sudah ditutup tercatat (section), jadi tidak bisa dibuka lagi walau aplikasi dibuka ulang.
// Pengecekan lintas perangkat (kunci sesi di server) dikerjakan di Paket 4 (backend).

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

export type SimAccessUsed = 'premium' | 'free' | 'ticket';

export type SimSession = {
  setId: string;
  startedAt: string;          // ISO
  deadline: string;           // ISO — waktu habis
  answers: (number | null)[]; // indeks pilihan per soal (urut soal di paket)
  flags: number[];            // indeks soal yang ditandai ragu
  section: number;            // bagian yang sedang dikerjakan; bagian < section sudah DIKUNCI
  pos: number;                // posisi soal di dalam bagian aktif
  via: SimAccessUsed;         // hak yang dipakai saat mulai
};

const KEY = 'monogatari:simSession:v1';

let current: SimSession | null = null;
let ready = false;
let snapshot: { session: SimSession | null; ready: boolean } = { session: null, ready: false };
const listeners = new Set<() => void>();

function emit() {
  snapshot = { session: current, ready };
  listeners.forEach((l) => l());
}

function persist() {
  const job = current ? AsyncStorage.setItem(KEY, JSON.stringify(current)) : AsyncStorage.removeItem(KEY);
  job.catch(() => {});
}

async function load() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    current = raw ? (JSON.parse(raw) as SimSession) : null;
  } catch {
    current = null;
  }
  ready = true;
  emit();
}
void load();

export function getSimSession(): SimSession | null {
  return current;
}

export function startSimSession(s: SimSession) {
  current = s;
  persist();
  emit();
}

export function updateSimSession(patch: Partial<SimSession>) {
  if (!current) return;
  current = { ...current, ...patch };
  persist();
  emit();
}

export function endSimSession() {
  current = null;
  persist();
  emit();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

/** Sesi simulasi aktif + apakah data sudah selesai dibaca dari penyimpanan. */
export function useSimSession(): { session: SimSession | null; ready: boolean } {
  return useSyncExternalStore(subscribe, () => snapshot, () => snapshot);
}