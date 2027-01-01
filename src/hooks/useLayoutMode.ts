// HOOK (v8 · Paket B): menentukan tata letak layar.
//   'desktop' = versi WEB dengan jendela selebar ≥ 1024 px → menu samping (SideNav) + konten lebar 2 kolom
//   'mobile'  = HP, tablet, dan web yang sempit → tampilan seperti aplikasi HP (tab bawah, 1 kolom)
// Aplikasi HP (Android/iOS) selalu 'mobile', jadi APK tidak berubah sama sekali.
// Nilai ikut berubah saat jendela browser diperbesar/diperkecil (useWindowDimensions).

import { Platform, useWindowDimensions } from 'react-native';

export const DESKTOP_MIN_WIDTH = 1024;

/** Lebar maksimal isi layar di desktop. */
export const DESKTOP_CONTENT = {
  /** layar tab (Belajar, Simulasi, Progres, Profil) — 2 kolom */
  wide: 1120,
  /** layar sesi / detail (flashcard, materi, latihan, simulasi, pengaturan) — 1 kolom di tengah */
  narrow: 720,
} as const;

/** Lebar menu samping desktop. */
export const SIDENAV_WIDTH = 248;

export type LayoutMode = 'mobile' | 'desktop';

export function useLayoutMode(): LayoutMode {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= DESKTOP_MIN_WIDTH ? 'desktop' : 'mobile';
}

export function useIsDesktop(): boolean {
  return useLayoutMode() === 'desktop';
}