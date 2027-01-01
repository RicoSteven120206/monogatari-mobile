// FITUR PWA (KHUSUS VERSI WEB)
//
// Semua fungsi aman dipanggil di Android/iOS: di luar web, nilainya "tidak tersedia" dan tidak melakukan apa-apa.
//
//   initPwa()         → dipanggil sekali dari layout utama (memasang pendengar event, cek pembaruan berkala)
//   usePwa()          → status untuk UI: bisa dipasang?, sudah terpasang?, iPhone?, versi baru siap?, online?
//   promptInstall()   → membuka dialog "Pasang aplikasi" milik browser (Chrome/Edge/Samsung Internet)
//   applyUpdate()     → mengaktifkan versi baru lalu memuat ulang halaman
//   checkForUpdate()  → cek versi baru sekarang (tombol di Profil)
//   useLeaveGuard(on) → peringatan browser saat menutup/memuat ulang tab (dipakai selama simulasi)
//   webDeviceName()   → "Chrome · Android", "Safari · iPhone", dst.
//
// Service worker didaftarkan oleh skrip kecil di public/index.html (lebih awal dari React),
// sedangkan file ini membaca hasilnya lewat window.__pwa.

import { useEffect, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

const IS_WEB = Platform.OS === 'web' && typeof window !== 'undefined';
const DISMISS_KEY = 'monogatari:pwa:installDismissedAt';
const VISITS_KEY = 'monogatari:pwa:visits';
const UPDATE_EVERY_MS = 30 * 60 * 1000;

type InstallChoice = { outcome: 'accepted' | 'dismissed'; platform?: string };
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<InstallChoice>;
};
type PwaGlobal = {
  installEvent: BeforeInstallPromptEvent | null;
  installed: boolean;
  swUrl: string;
  registration?: ServiceWorkerRegistration;
};
declare global {
  interface Window {
    __pwa?: PwaGlobal;
  }
  interface Navigator {
    standalone?: boolean;
  }
}

export type PwaState = {
  /** Berjalan di browser (bukan APK). */
  web: boolean;
  /** Browser menyediakan dialog pasang (Chrome, Edge, Samsung Internet, Opera). */
  installable: boolean;
  /** Sedang dibuka sebagai aplikasi terpasang (dari ikon layar utama / desktop). */
  standalone: boolean;
  /** iPhone/iPad: pemasangan manual lewat tombol Bagikan → Tambah ke Layar Utama. */
  ios: boolean;
  /** Service worker aktif → aplikasi bisa dibuka tanpa internet. */
  offlineReady: boolean;
  /** Versi baru sudah diunduh dan menunggu "Muat ulang". */
  updateReady: boolean;
  online: boolean;
  /** Berapa kali web ini dibuka di browser ini (untuk menentukan kapan menawarkan pasang). */
  visits: number;
  /** Pengguna menutup tawaran pasang dalam 14 hari terakhir. */
  installDismissed: boolean;
};

// ---------- deteksi ----------
function detectIos(): boolean {
  if (!IS_WEB) return false;
  const ua = navigator.userAgent;
  return /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
}

function detectStandalone(): boolean {
  if (!IS_WEB) return false;
  try {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: minimal-ui)').matches ||
      navigator.standalone === true
    );
  } catch {
    return false;
  }
}

function readNumber(key: string): number {
  try {
    return Number(window.localStorage.getItem(key) ?? 0) || 0;
  } catch {
    return 0;
  }
}

function writeValue(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // mode privat: abaikan
  }
}

function dismissedRecently(): boolean {
  const at = readNumber(DISMISS_KEY);
  return at > 0 && Date.now() - at < 14 * 24 * 60 * 60 * 1000;
}

// ---------- store ----------
let state: PwaState = {
  web: IS_WEB,
  installable: false,
  standalone: detectStandalone(),
  ios: detectIos(),
  offlineReady: false,
  updateReady: false,
  online: IS_WEB ? navigator.onLine !== false : true,
  visits: 0,
  installDismissed: false,
};
const listeners = new Set<() => void>();

function set(patch: Partial<PwaState>) {
  const next = { ...state, ...patch };
  const changed = (Object.keys(patch) as (keyof PwaState)[]).some((k) => next[k] !== state[k]);
  if (!changed) return;
  state = next;
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function usePwa(): PwaState {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

export function getPwaState(): PwaState {
  return state;
}

// ---------- service worker ----------
let watchedRegistration: ServiceWorkerRegistration | null = null;

function watchRegistration(reg: ServiceWorkerRegistration) {
  if (watchedRegistration === reg) return;
  watchedRegistration = reg;

  const hasController = () => !!navigator.serviceWorker.controller;
  if (reg.active) set({ offlineReady: true });
  if (reg.waiting && hasController()) set({ updateReady: true });

  reg.addEventListener('updatefound', () => {
    const worker = reg.installing;
    if (!worker) return;
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed') {
        // Ada controller lama → ini versi BARU. Tanpa controller → pemasangan pertama (offline siap).
        if (hasController()) set({ updateReady: true });
        else set({ offlineReady: true });
      }
      if (worker.state === 'activated') set({ offlineReady: true });
    });
  });
}

async function findRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (!IS_WEB || !('serviceWorker' in navigator)) return null;
  if (window.__pwa?.registration) return window.__pwa.registration;
  try {
    return (await navigator.serviceWorker.getRegistration('/')) ?? null;
  } catch {
    return null;
  }
}

let initialized = false;

/** Pasang semua pendengar PWA. Aman dipanggil berkali-kali. */
export function initPwa() {
  if (!IS_WEB || initialized) return;
  initialized = true;

  const visits = readNumber(VISITS_KEY) + 1;
  writeValue(VISITS_KEY, String(visits));
  set({
    visits,
    installDismissed: dismissedRecently(),
    installable: !!window.__pwa?.installEvent,
    standalone: detectStandalone(),
  });

  window.addEventListener('pwa:installable', () => set({ installable: true }));
  window.addEventListener('pwa:installed', () => set({ installable: false, standalone: true }));
  window.addEventListener('online', () => set({ online: true }));
  window.addEventListener('offline', () => set({ online: false }));
  try {
    window.matchMedia('(display-mode: standalone)').addEventListener('change', () => set({ standalone: detectStandalone() }));
  } catch {
    // browser lama: abaikan
  }

  const attach = () => {
    void findRegistration().then((reg) => reg && watchRegistration(reg));
  };
  window.addEventListener('pwa:registered', attach);
  attach();

  if ('serviceWorker' in navigator) {
    // Pembaruan berkala + saat tab kembali dibuka
    setInterval(() => void checkForUpdate(), UPDATE_EVERY_MS);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void checkForUpdate();
    });
  }

  // Minta browser tidak menghapus data belajar (localStorage/IndexedDB) saat ruang penyimpanan penuh.
  void (async () => {
    try {
      if (navigator.storage?.persisted && !(await navigator.storage.persisted())) {
        await navigator.storage.persist();
      }
    } catch {
      // tidak didukung: abaikan
    }
  })();
}

/** Cek versi baru sekarang. Mengembalikan true jika ada versi baru yang siap. */
export async function checkForUpdate(): Promise<boolean> {
  const reg = await findRegistration();
  if (!reg) return false;
  watchRegistration(reg);
  try {
    await reg.update();
  } catch {
    return state.updateReady; // offline: pakai status terakhir
  }
  // Tunggu sebentar sampai pemasangan versi baru selesai (jika ada)
  for (let i = 0; i < 20 && reg.installing; i++) {
    await new Promise((r) => setTimeout(r, 250));
  }
  if (reg.waiting && navigator.serviceWorker.controller) set({ updateReady: true });
  return state.updateReady;
}

/** Aktifkan versi baru lalu muat ulang halaman. */
export async function applyUpdate() {
  if (!IS_WEB) return;
  const reg = await findRegistration();
  const waiting = reg?.waiting;
  if (!waiting) {
    window.location.reload();
    return;
  }
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloaded) return;
    reloaded = true;
    window.location.reload();
  });
  waiting.postMessage({ type: 'SKIP_WAITING' });
  // Cadangan jika controllerchange tidak terpicu
  setTimeout(() => {
    if (!reloaded) window.location.reload();
  }, 3000);
}

/** Buka dialog pasang milik browser. Hasil: 'accepted' | 'dismissed' | 'unavailable'. */
export async function promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  const event = IS_WEB ? window.__pwa?.installEvent : null;
  if (!event) return 'unavailable';
  try {
    await event.prompt();
    const choice = await event.userChoice;
    if (window.__pwa) window.__pwa.installEvent = null; // event hanya bisa dipakai sekali
    set({ installable: false });
    if (choice.outcome === 'dismissed') dismissInstall();
    return choice.outcome;
  } catch {
    return 'unavailable';
  }
}

/** Sembunyikan tawaran pasang selama 14 hari. */
export function dismissInstall() {
  if (!IS_WEB) return;
  writeValue(DISMISS_KEY, String(Date.now()));
  set({ installDismissed: true });
}

/** Hapus cache audio yang tersimpan di browser (pengaturan penyimpanan). */
export function clearAudioCache() {
  if (!IS_WEB || !navigator.serviceWorker?.controller) return;
  navigator.serviceWorker.controller.postMessage({ type: 'CLEAR_AUDIO' });
}

// ---------- peringatan keluar halaman ----------
/**
 * Saat `active` true, browser menampilkan peringatan bawaan ("Tinggalkan situs?") jika tab ditutup
 * atau dimuat ulang. Dipakai selama simulasi berjalan. Di Android/iOS tidak melakukan apa-apa.
 */
export function useLeaveGuard(active: boolean) {
  useEffect(() => {
    if (!IS_WEB || !active) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [active]);
}

// ---------- nama perangkat ----------
/** Nama browser + sistem operasi dari user agent, mis. "Chrome · Android". */
export function webDeviceName(): string {
  if (!IS_WEB) return 'Browser web';
  const ua = navigator.userAgent;
  const browser = /SamsungBrowser/i.test(ua)
    ? 'Samsung Internet'
    : /EdgA?\//i.test(ua)
      ? 'Edge'
      : /OPR\/|Opera/i.test(ua)
        ? 'Opera'
        : /FxiOS|Firefox/i.test(ua)
          ? 'Firefox'
          : /CriOS|Chrome/i.test(ua)
            ? 'Chrome'
            : /Safari/i.test(ua)
              ? 'Safari'
              : 'Browser';
  const os = detectIos()
    ? /ipad/i.test(ua) || /macintosh/i.test(ua)
      ? 'iPad'
      : 'iPhone'
    : /Android/i.test(ua)
      ? 'Android'
      : /Windows/i.test(ua)
        ? 'Windows'
        : /CrOS/i.test(ua)
          ? 'Chromebook'
          : /Mac OS X|Macintosh/i.test(ua)
            ? 'Mac'
            : /Linux/i.test(ua)
              ? 'Linux'
              : 'Web';
  return `${browser} · ${os}`;
}