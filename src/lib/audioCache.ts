// CACHE AUDIO DI HP (expo-file-system) — v5.4
// File audio dari server disimpan di folder cache HP:
//   <cache>/audio/google/3f2a9c1b0d4e5f67.mp3
//   <cache>/audio/voicevox/98fdfc0a7426bbb0.wav
// Keuntungannya:
//   • ketukan kedua langsung bunyi (tidak menunggu internet)
//   • setelah "Unduh untuk offline" di layar Tes suara, audio tetap jalan tanpa internet
// Nama file dari server sudah unik (hash teks), jadi aman disimpan dengan nama yang sama.
// Di web tidak ada cache: audio langsung diputar dari URL.

import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import type { ServerAudioEngine } from './audioManifest';

const ENABLED = Platform.OS !== 'web';

function engineDir(engine: ServerAudioEngine): Directory {
  return new Directory(Paths.cache, 'audio', engine);
}

function ensureDir(engine: ServerAudioEngine): Directory {
  const dir = engineDir(engine);
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

/** Ambil engine & nama file dari URL ".../audio/<engine>/<nama>". */
function parse(url: string): { engine: ServerAudioEngine; name: string } | null {
  const m = /\/audio\/(google|voicevox)\/([A-Za-z0-9._-]+)$/.exec(url.split('?')[0]);
  return m ? { engine: m[1] as ServerAudioEngine, name: m[2] } : null;
}

/** Alamat file lokal jika sudah tersimpan, atau null. */
export function cachedUri(url: string): string | null {
  if (!ENABLED) return null;
  const p = parse(url);
  if (!p) return null;
  try {
    const f = new File(engineDir(p.engine), p.name);
    return f.exists && (f.size ?? 0) > 0 ? f.uri : null;
  } catch {
    return null;
  }
}

const downloading = new Map<string, Promise<boolean>>();

/** Unduh satu file ke cache (tidak mengunduh dua kali). true = tersimpan. */
export function saveToCache(url: string): Promise<boolean> {
  if (!ENABLED) return Promise.resolve(false);
  if (cachedUri(url)) return Promise.resolve(true);
  const p = parse(url);
  if (!p) return Promise.resolve(false);
  const running = downloading.get(url);
  if (running) return running;

  const job = (async () => {
    try {
      const dir = ensureDir(p.engine);
      const target = new File(dir, p.name);
      if (target.exists) target.delete(); // sisa unduhan rusak (ukuran 0)
      await File.downloadFileAsync(url, target);
      return true;
    } catch {
      return false;
    } finally {
      downloading.delete(url);
    }
  })();
  downloading.set(url, job);
  return job;
}

export type DownloadProgress = { done: number; total: number; failed: number };

/** Unduh banyak file (untuk tombol "Unduh untuk offline"). */
export async function saveAllToCache(
  urls: string[],
  onProgress?: (p: DownloadProgress) => void,
  concurrency = 4,
): Promise<DownloadProgress> {
  const progress: DownloadProgress = { done: 0, total: urls.length, failed: 0 };
  if (!ENABLED) return progress;
  const queue = [...urls];
  const worker = async () => {
    while (queue.length) {
      const url = queue.shift()!;
      const ok = await saveToCache(url);
      progress.done++;
      if (!ok) progress.failed++;
      onProgress?.({ ...progress });
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, concurrency) }, worker));
  return progress;
}

/** Jumlah file & ukuran cache satu engine. */
export function cacheInfo(engine: ServerAudioEngine): { files: number; bytes: number } {
  if (!ENABLED) return { files: 0, bytes: 0 };
  try {
    const dir = engineDir(engine);
    if (!dir.exists) return { files: 0, bytes: 0 };
    let files = 0;
    let bytes = 0;
    for (const item of dir.list()) {
      if (item instanceof File) {
        files++;
        bytes += item.size ?? 0;
      }
    }
    return { files, bytes };
  } catch {
    return { files: 0, bytes: 0 };
  }
}

/** Hapus semua audio tersimpan satu engine. */
export function clearCache(engine: ServerAudioEngine) {
  if (!ENABLED) return;
  try {
    const dir = engineDir(engine);
    if (dir.exists) dir.delete();
  } catch {}
}

export const audioCacheEnabled = ENABLED;