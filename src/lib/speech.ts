// SUARA BAHASA JEPANG — v5.5 (KHUSUS FRONTEND, tanpa server & tanpa file audio)
// Semua layar tetap memanggil speakJa(teks). Yang dikerjakan file ini:
//   1. Mencari SEMUA suara bahasa Jepang yang terpasang di HP/browser (bukan suara Inggris
//      yang dipaksa membaca huruf Jepang).
//   2. Memberi nilai kualitas lalu otomatis memakai yang terbaik:
//        Android → suara Google "ja-jp-x-…-network" (paling halus, perlu internet),
//                  lalu "…-local" (offline)
//        iPhone  → suara Premium / Enhanced (diunduh di Pengaturan iPhone)
//        Browser → "Microsoft Nanami Online (Natural)" (Edge) atau "Google 日本語" (Chrome)
//   3. Pengguna bisa memilih suara & kecepatan sendiri (layar Pengaturan → Suara Jepang);
//      pilihannya disimpan di HP.
//   4. Jika suara pilihan gagal, otomatis diulang dengan suara Jepang bawaan.
//   5. Teks dirapikan dulu supaya pengucapannya lebih alami (lihat tidyJa).

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useState } from 'react';
import { Linking, Platform } from 'react-native';

/* ───────────── Pengaturan suara (disimpan di HP) ───────────── */

export type SpeedKey = 'lambat' | 'normal' | 'cepat';

export const SPEEDS: Record<SpeedKey, { label: string; factor: number }> = {
  lambat: { label: 'Lambat', factor: 0.8 },
  normal: { label: 'Normal', factor: 1 },
  cepat: { label: 'Cepat', factor: 1.15 },
};

export type VoiceSettings = {
  /** identifier suara pilihan; null = otomatis (terbaik) */
  voiceId: string | null;
  speed: SpeedKey;
};

/** Kecepatan dasar. Layar yang ingin "pelan" memanggil speakJa(teks, 0.6). */
export const RATE = 0.9;
const PITCH = 1.0;
const SETTINGS_KEY = 'monogatari:voiceSettings';
const DEFAULT_SETTINGS: VoiceSettings = { voiceId: null, speed: 'normal' };

let settings: VoiceSettings = DEFAULT_SETTINGS;
let settingsLoaded: Promise<void> | null = null;
const listeners = new Set<() => void>();

function loadSettings(): Promise<void> {
  if (!settingsLoaded) {
    settingsLoaded = (async () => {
      try {
        const raw = await AsyncStorage.getItem(SETTINGS_KEY);
        if (raw) settings = { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<VoiceSettings>) };
      } catch {}
    })();
  }
  return settingsLoaded;
}

async function saveSettings(next: Partial<VoiceSettings>) {
  await loadSettings();
  settings = { ...settings, ...next };
  try {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {}
  listeners.forEach((l) => l());
}

/* ───────────── Daftar & penilaian suara Jepang ───────────── */

export type JaVoice = {
  id: string;
  name: string;
  /** 3 = terbaik, 2 = bagus, 1 = standar */
  tier: 1 | 2 | 3;
  /** true = butuh internet (suara online Google/Microsoft) */
  online: boolean;
  score: number;
};

const isJapanese = (lang?: string) => !!lang && /^ja([-_]|$)/i.test(lang.trim());

function rate(v: Speech.Voice): JaVoice {
  const id = `${v.identifier} ${v.name}`.toLowerCase();
  const online = /network|online|natural|google/.test(id) && !/local/.test(id);
  let score = 0;
  if (v.quality === Speech.VoiceQuality.Enhanced) score += 40;
  if (id.includes('premium')) score += 45;
  if (id.includes('enhanced')) score += 35;
  if (id.includes('natural') || id.includes('neural')) score += 50; // Edge: Nanami/Keita Online (Natural)
  if (id.includes('network')) score += 30; // Android: suara online Google
  if (id.includes('google')) score += 25; // Chrome: "Google 日本語"
  if (id.includes('local')) score += 10; // Android offline
  if (id.includes('compact')) score -= 20; // iPhone suara kecil bawaan
  if (id.includes('eloquence') || id.includes('novelty')) score -= 30; // suara robot/efek iPhone
  const tier: JaVoice['tier'] = score >= 45 ? 3 : score >= 20 ? 2 : 1;
  return { id: v.identifier, name: prettyName(v), tier, online, score };
}

function prettyName(v: Speech.Voice): string {
  let n = (v.name || v.identifier).trim();
  n = n.replace(/^com\.apple\.(voice|ttsbundle|speech\.synthesis\.voice)\.(premium|enhanced|compact)?\.?/i, '');
  n = n.replace(/^ja-jp-x-/i, 'Google ').replace(/-network$/i, ' (online)').replace(/-local$/i, ' (offline)');
  return n.length > 34 ? `${n.slice(0, 33)}…` : n;
}

let voicesCache: JaVoice[] | null = null;

async function fetchVoices(): Promise<Speech.Voice[]> {
  // Di sebagian HP/browser daftar suara baru siap setelah beberapa saat → coba 2x, maks 1,5 dtk.
  for (let attempt = 0; attempt < 2; attempt++) {
    const list = await Promise.race([
      Speech.getAvailableVoicesAsync().catch(() => [] as Speech.Voice[]),
      new Promise<Speech.Voice[]>((resolve) => setTimeout(() => resolve([]), 1500)),
    ]);
    if (list.length) return list;
    await new Promise((r) => setTimeout(r, 600));
  }
  return [];
}

/** Semua suara Jepang di HP, urut dari yang terbaik. */
export async function japaneseVoices(force = false): Promise<JaVoice[]> {
  if (voicesCache && !force) return voicesCache;
  const seen = new Set<string>();
  const list = (await fetchVoices())
    .filter((v) => isJapanese(v.language) && !seen.has(v.identifier) && seen.add(v.identifier))
    .map(rate)
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  if (list.length || force) voicesCache = list;
  return list;
}

/** Suara yang dipakai sekarang: pilihan pengguna (jika masih ada) atau yang terbaik. */
export async function activeVoice(): Promise<JaVoice | null> {
  await loadSettings();
  const list = await japaneseVoices();
  return list.find((v) => v.id === settings.voiceId) ?? list[0] ?? null;
}

/* ───────────── Merapikan teks supaya lebih alami ───────────── */

const SMALL_TO_BIG: Record<string, string> = {
  ぁ: 'あ', ぃ: 'い', ぅ: 'う', ぇ: 'え', ぉ: 'お', ゃ: 'や', ゅ: 'ゆ', ょ: 'よ', っ: 'つ', ゎ: 'わ',
  ァ: 'ア', ィ: 'イ', ゥ: 'ウ', ェ: 'エ', ォ: 'オ', ャ: 'ヤ', ュ: 'ユ', ョ: 'ヨ', ッ: 'ツ', ヮ: 'ワ',
};

/**
 * Rapikan teks sebelum dibacakan:
 *  - huruf kecil sendirian (ゃ, っ) dibaca seperti huruf besarnya, bukan dilewati
 *  - "ー" sendirian dibaca "ちょうおん" (tanda panjang)
 *  - spasi di antara huruf Jepang dibuang (sisa gabungan token cerita)
 *  - tanda 〜 / ～ / ・ dibuang supaya tidak dibaca "nami" atau berhenti aneh
 */
export function tidyJa(text: string): string {
  let t = text.trim();
  if (t.length === 1 && SMALL_TO_BIG[t]) return SMALL_TO_BIG[t];
  if (t === 'ー') return 'ちょうおん';
  t = t.replace(/([\u3040-\u30ff\u3400-\u9fff])[\s\u3000]+(?=[\u3040-\u30ff\u3400-\u9fff])/g, '$1');
  t = t.replace(/[〜～・]/g, '');
  return t;
}

/* ───────────── Bicara ───────────── */

let seq = 0;

/**
 * Ucapkan teks Jepang dengan suara Jepang terbaik di HP.
 * @param text teks Jepang (sebaiknya kana untuk kosakata, supaya bacaannya pasti benar)
 * @param rate kecepatan dasar (0.6 = pelan). Dikalikan pilihan kecepatan pengguna.
 */
export function speakJa(text: string, rate: number = RATE) {
  const t = tidyJa(text);
  if (!t) return;
  const my = ++seq;
  Speech.stop();
  void (async () => {
    const voice = await activeVoice();
    if (my !== seq) return;
    const r = Math.min(1.6, Math.max(0.4, rate * SPEEDS[settings.speed].factor));
    const base: Speech.SpeechOptions = { language: 'ja-JP', rate: r, pitch: PITCH };
    Speech.speak(t, {
      ...base,
      ...(voice ? { voice: voice.id } : {}),
      // Suara pilihan gagal (mis. data suara belum terunduh) → ulang dengan suara Jepang bawaan.
      onError: () => {
        if (my === seq && voice) Speech.speak(t, base);
      },
    });
  })();
}

/** Coba satu suara tertentu (dipakai di layar pilih suara). */
export function previewVoice(voiceId: string | null, text = 'こんにちは。にほんごを べんきょうしましょう。') {
  const my = ++seq;
  Speech.stop();
  void (async () => {
    await loadSettings();
    if (my !== seq) return;
    Speech.speak(tidyJa(text), {
      language: 'ja-JP',
      rate: RATE * SPEEDS[settings.speed].factor,
      pitch: PITCH,
      ...(voiceId ? { voice: voiceId } : {}),
    });
  })();
}

export function stopSpeech() {
  seq++;
  Speech.stop();
}

/** true jika HP/browser punya minimal satu suara bahasa Jepang. */
export async function hasJapaneseVoice(): Promise<boolean> {
  return (await japaneseVoices()).length > 0;
}

/* ───────────── Pengaturan HP ───────────── */

/**
 * Buka pengaturan suara HP supaya pengguna bisa memasang data suara Jepang.
 * Android: Pengaturan → Output text-to-speech. iPhone tidak mengizinkan membuka halaman itu
 * langsung, jadi dibuka pengaturan aplikasi dan pengguna diberi petunjuk.
 */
export async function openVoiceSettings(): Promise<boolean> {
  if (Platform.OS === 'android') {
    for (const action of ['com.android.settings.TTS_SETTINGS', 'android.speech.tts.engine.INSTALL_TTS_DATA']) {
      try {
        await Linking.sendIntent(action);
        return true;
      } catch {}
    }
  }
  if (Platform.OS !== 'web') {
    try {
      await Linking.openSettings();
      return true;
    } catch {}
  }
  return false;
}

/* ───────────── Hook untuk layar ───────────── */

/** Daftar suara Jepang + pengaturan yang tersimpan, untuk layar pilih suara & Pengaturan. */
export function useJapaneseVoices() {
  const [voices, setVoices] = useState<JaVoice[]>(voicesCache ?? []);
  const [current, setCurrent] = useState<VoiceSettings>(settings);
  const [active, setActive] = useState<JaVoice | null>(null);
  const [loading, setLoading] = useState(true);

  const sync = useCallback(async (force = false) => {
    await loadSettings();
    const list = await japaneseVoices(force);
    setVoices(list);
    setCurrent(settings);
    setActive(list.find((v) => v.id === settings.voiceId) ?? list[0] ?? null);
    setLoading(false);
  }, []);

  useEffect(() => {
    void sync();
    const l = () => void sync();
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, [sync]);

  return {
    voices,
    settings: current,
    active,
    loading,
    refresh: () => sync(true),
    chooseVoice: (voiceId: string | null) => saveSettings({ voiceId }),
    chooseSpeed: (speed: SpeedKey) => saveSettings({ speed }),
  };
}