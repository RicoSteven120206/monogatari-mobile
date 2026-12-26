// DAFTAR FILE AUDIO DI SERVER (manifest) — v5.4
// Script backend (scripts/tts/*.mjs) membuat file audio + manifest.json:
//   {ENV.apiUrl}/audio/google/manifest.json
//   {ENV.apiUrl}/audio/voicevox/manifest.json
// Isi manifest:
//   { "engine": "google", "voice": "ja-JP-Chirp3-HD-Kore", "credit": null,
//     "items": { "ありがとう": "3f2a9c….mp3", ... } }
// Kunci "items" = teks Jepang yang sudah dinormalkan (spasi dibuang) — aturan
// normalJa() di sini HARUS sama dengan normalizeJa() di scripts/tts/common.mjs.
// v5.4: manifest terakhir disimpan di HP (AsyncStorage), jadi saat offline aplikasi
// tetap tahu nama file audio dan bisa memutar audio yang sudah ada di cache.
// Jika "rev" atau "voice" di manifest berubah (audio dibuat ulang), cache lama dihapus.

import { ENV } from '@/config/env';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { clearCache } from './audioCache';

export type ServerAudioEngine = 'google' | 'voicevox';

export type AudioManifest = {
  engine: string;
  voice: string;
  credit?: string | null;
  /** naik setiap audio dibuat ulang semua (--force) */
  rev?: number;
  updatedAt?: string;
  items: Record<string, string>;
};

const RETRY_MS = 60_000;
const storeKey = (engine: ServerAudioEngine) => `monogatari:audioManifest:${engine}`;
const cache: Partial<Record<ServerAudioEngine, AudioManifest>> = {};
const pending: Partial<Record<ServerAudioEngine, Promise<AudioManifest | null>>> = {};
const failedAt: Partial<Record<ServerAudioEngine, number>> = {};

export function normalJa(text: string): string {
  return text.replace(/[\s\u3000]+/g, '');
}

export function audioBase(engine: ServerAudioEngine): string {
  return `${ENV.apiUrl}/audio/${engine}`;
}

async function readStored(engine: ServerAudioEngine): Promise<AudioManifest | null> {
  try {
    const raw = await AsyncStorage.getItem(storeKey(engine));
    return raw ? (JSON.parse(raw) as AudioManifest) : null;
  } catch {
    return null;
  }
}

async function fetchManifest(engine: ServerAudioEngine): Promise<AudioManifest | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 6000);
  try {
    const res = await fetch(`${audioBase(engine)}/manifest.json`, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as AudioManifest;
    if (!data || typeof data.items !== 'object') throw new Error('manifest tidak valid');

    const old = await readStored(engine);
    if (old && (old.voice !== data.voice || (old.rev ?? 0) !== (data.rev ?? 0))) clearCache(engine);
    try {
      await AsyncStorage.setItem(storeKey(engine), JSON.stringify(data));
    } catch {}

    cache[engine] = data;
    delete failedAt[engine];
    return data;
  } catch {
    failedAt[engine] = Date.now();
    // Offline / server mati → pakai manifest terakhir yang tersimpan di HP.
    const stored = cache[engine] ?? (await readStored(engine));
    if (stored) cache[engine] = stored;
    return stored;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Ambil manifest (disimpan di memori). null jika server/manifest tidak ada dan belum pernah tersimpan.
 * force = selalu ambil ulang dari server (layar Tes suara).
 */
export function loadManifest(engine: ServerAudioEngine, force = false): Promise<AudioManifest | null> {
  if (ENV.offlineOnly || !ENV.apiUrl) return Promise.resolve(null);
  const start = () => {
    if (!pending[engine]) {
      pending[engine] = fetchManifest(engine).finally(() => {
        delete pending[engine];
      });
    }
    return pending[engine]!;
  };
  const lastFail = failedAt[engine];
  const retryDue = !!lastFail && Date.now() - lastFail >= RETRY_MS;

  if (!force && cache[engine]) {
    // Langsung pakai yang ada; jika sebelumnya gagal (offline), coba segarkan di belakang layar.
    if (retryDue) void start();
    return Promise.resolve(cache[engine]!);
  }
  if (!force && lastFail && !retryDue) return Promise.resolve(null);
  return start();
}

/** URL file audio untuk teks ini, atau null jika belum dibuat di server. */
export async function audioUrlFor(text: string, engine: ServerAudioEngine): Promise<string | null> {
  const m = await loadManifest(engine);
  const file = m?.items[normalJa(text)];
  return file ? `${audioBase(engine)}/${file}` : null;
}

/** Semua URL audio di manifest (untuk "Unduh untuk offline"). */
export async function allAudioUrls(engine: ServerAudioEngine): Promise<string[]> {
  const m = await loadManifest(engine);
  return m ? Object.values(m.items).map((f) => `${audioBase(engine)}/${f}`) : [];
}

/** Kredit suara yang wajib ditampilkan (VOICEVOX), contoh "VOICEVOX:四国めたん". */
export function useAudioCredit(): string | null {
  const engine = ENV.audioEngine;
  const [credit, setCredit] = useState<string | null>(
    engine === 'device' ? null : cache[engine]?.credit ?? null,
  );
  useEffect(() => {
    if (engine === 'device') return;
    let alive = true;
    void loadManifest(engine).then((m) => {
      if (alive) setCredit(m?.credit ?? null);
    });
    return () => {
      alive = false;
    };
  }, [engine]);
  return credit;
}