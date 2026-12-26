// PEMUTAR FILE AUDIO (expo-audio) — v5.4
// Memutar file MP3/WAV dari server (hasil Google Chirp 3 HD atau VOICEVOX).
// Satu pemutar dipakai ulang untuk semua suara (saran dokumentasi Expo: jangan
// membuat pemutar baru setiap kali bunyi diputar).
//
// v5.4: jika file sudah ada di cache HP (audioCache.ts) → diputar dari file lokal
//       (cepat & bisa offline). Jika belum → diputar dari server lalu disimpan ke cache.
//
// playUrl(url) → true  jika audio berhasil dimuat dan mulai diputar
//              → false jika gagal / terlalu lama (pemanggil lalu memakai suara HP)

import { createAudioPlayer, setAudioModeAsync, type AudioPlayer, type AudioStatus } from 'expo-audio';
import { cachedUri, saveToCache } from './audioCache';

const LOAD_TIMEOUT_MS = 4000;

let player: AudioPlayer | null = null;
let modeReady = false;
let playSeq = 0;

async function ensureMode() {
  if (modeReady) return;
  modeReady = true;
  try {
    // Tetap berbunyi walau iPhone di mode senyap; musik lain dikecilkan sebentar.
    await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'duckOthers' });
  } catch {
    // web / perangkat yang tidak mendukung: abaikan
  }
}

function getPlayer(): AudioPlayer {
  if (!player) player = createAudioPlayer(null);
  return player;
}

/**
 * Putar audio dari URL.
 * @param url  alamat lengkap file di server, contoh http://10.47.160.98:3000/api/audio/google/ab12.mp3
 * @param rate kecepatan putar (1 = normal, 0.6 = lambat). Nada tetap natural (pitch correction).
 */
export async function playUrl(url: string, rate = 1): Promise<boolean> {
  await ensureMode();
  const my = ++playSeq;
  const p = getPlayer();
  const local = cachedUri(url);

  return new Promise<boolean>((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      sub.remove();
      if (!ok && my === playSeq) {
        try {
          p.pause();
        } catch {}
      }
      if (ok && !local) void saveToCache(url); // simpan untuk ketukan berikutnya / offline
      resolve(ok);
    };

    const sub = p.addListener('playbackStatusUpdate', (s: AudioStatus) => {
      if (my !== playSeq) return finish(false); // sudah diganti suara lain
      if (s.isLoaded && (s.playing || s.currentTime > 0 || s.didJustFinish)) finish(true);
    });
    const timer = setTimeout(() => finish(false), LOAD_TIMEOUT_MS);

    try {
      p.replace({ uri: local ?? url });
      const r = Math.min(2, Math.max(0.5, rate));
      p.setPlaybackRate(r, 'high');
      void p.seekTo(0);
      p.play();
    } catch {
      finish(false);
    }
  });
}

/** Hentikan audio file yang sedang diputar. */
export function stopAudio() {
  playSeq++;
  try {
    player?.pause();
  } catch {}
}