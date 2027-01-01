// ORGANISM (v8 · Paket C): PENJAGA ALAMAT MODE UJI COBA + chip langkah.
// Dipasang di _layout.tsx hanya saat EXPO_PUBLIC_USER_TEST=true. Tidak menggambar layar apa pun,
// hanya mengalihkan alamat yang tidak boleh dibuka dan menampilkan chip kecil "UJI 3/8" (di tempat pita DEMO).
//
// Aturan alamat:
//   /simulasi, /premium, /tiket, /masuk, /pengaturan, /backend-tes, /audio-tes, /sesi/…  → Beranda (+ toast)
//   /materi, /cerita, /latihan untuk pertemuan selain Pertemuan 1                        → Beranda (+ toast)
//   /onboarding                                                                          → /uji/intro
//   /materi/m1 (≥3), /cerita/s-m1 (≥4), /latihan/m1 (≥5), /uji/kartu (≥6), /flashcard (≥7), /uji/selesai (8)
//       → hanya jika langkahnya sudah terbuka; jika belum → layar langkah aktif
//   /uji/intro setelah onboarding selesai → layar langkah aktif
//   /, /tes, /progres, /profil, /kartu, /huruf, /kosakata → boleh dibuka
// Muat ulang di tengah alur: langkah dibaca dari services/userTest.ts (effectiveStep).

import { UT_MEETING_ID, UT_TOTAL, UT_UNAVAILABLE } from '@/config/userTest';
import { useContent } from '@/hooks/useContent';
import { useToast } from '@/hooks/useToast';
import { effectiveStep, stepHref, useUserTest } from '@/services/userTest';
import { useApp } from '@/store/AppStore';
import { storyForMeeting } from '@/store/selectors';
import { colors, fonts } from '@/theme/index';
import { router, usePathname, type Href } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Text as RNText, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const BLOCKED = ['/simulasi', '/premium', '/tiket', '/masuk', '/pengaturan', '/backend-tes', '/audio-tes', '/sesi'];

type Decision = { to: Href; toast?: boolean } | null;

function decide(path: string, step: number, storyId: string | undefined, onboarded: boolean, active: Href): Decision {
  const seg = path.split('/').filter(Boolean);
  const first = seg[0] ? `/${seg[0]}` : '/';
  const id = seg[1];

  if (BLOCKED.includes(first)) return { to: '/', toast: true };
  if (first === '/onboarding') return { to: '/uji/intro' };

  if (first === '/uji') {
    if (id === 'intro') return step <= 2 ? null : { to: active };
    if (id === 'kartu') return step >= 6 ? null : { to: active };
    if (id === 'selesai') return step >= 8 ? null : { to: active };
    return { to: active };
  }

  // sebelum onboarding uji selesai, semua layar lain → intro
  if (!onboarded || step <= 2) return { to: '/uji/intro' };

  if (first === '/materi') {
    if (id !== UT_MEETING_ID) return { to: '/', toast: true };
    return step >= 3 ? null : { to: active };
  }
  if (first === '/cerita') {
    if (!storyId || id !== storyId) return { to: '/', toast: true };
    return step >= 4 ? null : { to: active };
  }
  if (first === '/latihan') {
    if (id !== UT_MEETING_ID) return { to: '/', toast: true };
    return step >= 5 ? null : { to: active };
  }
  if (first === '/flashcard') return step >= 7 ? null : { to: active };
  return null;
}

/** Chip kecil di pojok kanan atas: posisi pengguna dalam siklus uji coba. */
function StepChip({ step }: { step: number }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      pointerEvents="none"
      style={[styles.chip, { top: insets.top + 4 }]}
      accessibilityLabel={`Uji coba, langkah ${step} dari ${UT_TOTAL}`}>
      <RNText style={styles.chipText}>
        UJI {Math.min(step, UT_TOTAL)}/{UT_TOTAL}
      </RNText>
    </View>
  );
}

export function UserTestGate() {
  const path = usePathname();
  const { state, hydrated } = useApp();
  const { content } = useContent();
  const { data, ready } = useUserTest();
  const toast = useToast();
  const last = useRef('');

  const step = effectiveStep(data, state, content);
  const storyId = storyForMeeting(content, UT_MEETING_ID)?.id;
  const onboarded = !!state.profile.onboarded;

  useEffect(() => {
    if (!ready || !hydrated) return;
    const d = decide(path || '/', step, storyId, onboarded, stepHref(step, content));
    if (!d) {
      last.current = '';
      return;
    }
    const key = `${path}>${JSON.stringify(d.to)}`;
    if (last.current === key) return; // hindari pengalihan berulang
    last.current = key;
    if (d.toast) toast(UT_UNAVAILABLE);
    router.replace(d.to);
  }, [path, step, storyId, onboarded, ready, hydrated, content, toast]);

  if (!ready) return null;
  return <StepChip step={step} />;
}

const styles = StyleSheet.create({
  chip: {
    position: 'absolute',
    right: 8,
    backgroundColor: colors.navy,
    borderRadius: 99,
    paddingHorizontal: 8,
    paddingVertical: 2,
    opacity: 0.85,
  },
  chipText: { color: '#FFFFFF', fontFamily: fonts.extrabold, fontSize: 10, letterSpacing: 1 },
});