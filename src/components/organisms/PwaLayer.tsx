// ORGANISM (PWA, khusus web): lapisan di atas semua layar. Di Android/iOS tidak menggambar apa pun.
//   1. Banner "Versi baru siap → Muat ulang" (tidak muncul saat sedang latihan/flashcard/simulasi).
//   2. Pil "Offline" saat koneksi putus (hanya mode server; mode offline memang tanpa internet).
//   3. Tawaran "Pasang aplikasi" di Beranda/Progres, mulai kunjungan ke-2, bisa ditutup 14 hari.
//   4. Peringatan browser saat menutup/memuat ulang tab ketika simulasi sedang berjalan.

import { ENV } from '@/config/env';
import { USER_TEST } from '@/config/userTest';
import { useContent } from '@/hooks/useContent';
import { applyUpdate, dismissInstall, initPwa, useLeaveGuard, usePwa } from '@/services/pwa';
import { useSimSession } from '@/services/simSession';
import { effectiveStep, useUserTest } from '@/services/userTest';
import { useApp } from '@/store/AppStore';
import { colors, fonts, shadow } from '@/theme/index';
import { usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, Text } from '../atoms';
import { InstallAppSheet } from './InstallAppSheet';

/** Layar yang butuh fokus penuh: banner pembaruan & tawaran pasang tidak ditampilkan di sini. */
const FOCUS_ROUTES = [
  /^\/simulasi/,
  /^\/latihan\//,
  /^\/flashcard/,
  /^\/sesi\//,
  /^\/materi\//,
  /^\/cerita\//,
  /^\/onboarding/,
  /^\/masuk/,
  /^\/uji\//,
];
/** Tawaran pasang hanya di tab ini (tab Profil sudah punya kartu sendiri). */
const NUDGE_ROUTES = new Set(['/', '/progres']);
/** Mode uji coba: tawaran pasang hanya di Beranda, setelah siklus 8 langkah selesai. */
const UT_NUDGE_ROUTES = new Set(['/']);
/** Tinggi tab bar melayang + jaraknya (AppTabBar). */
const TAB_BAR_SPACE = 86;

function useSimulationRunning(): boolean {
  const { session } = useSimSession();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!session) return;
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(t);
  }, [session]);
  return !!session && new Date(session.deadline).getTime() > now;
}

function WebPwaLayer() {
  const pwa = usePwa();
  const { state } = useApp();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [updateHidden, setUpdateHidden] = useState(false);
  const simRunning = useSimulationRunning();
  const { content } = useContent();
  const { data: ut } = useUserTest();
  const utDone = USER_TEST && effectiveStep(ut, state, content) >= 8;

  useEffect(() => {
    initPwa();
  }, []);

  useLeaveGuard(simRunning);

  const focused = FOCUS_ROUTES.some((re) => re.test(pathname));
  const showUpdate = pwa.updateReady && !focused && !updateHidden;
  const showOffline = !pwa.online && !ENV.offlineOnly;
  const showNudge =
    !showUpdate &&
    !sheetOpen &&
    state.profile.onboarded &&
    (USER_TEST ? utDone && UT_NUDGE_ROUTES.has(pathname) : NUDGE_ROUTES.has(pathname) && pwa.visits >= 2) &&
    !pwa.standalone &&
    (pwa.installable || pwa.ios) &&
    !pwa.installDismissed;

  return (
    <>
      {showOffline ? (
        <View pointerEvents="none" style={[styles.offlineWrap, { top: insets.top + 6 }]}>
          <View style={styles.offline}>
            <Icon name="cloud-offline-outline" size={14} color="#FFFFFF" />
            <Text style={styles.offlineText}>Offline · progres tetap tersimpan di perangkat ini</Text>
          </View>
        </View>
      ) : null}

      {showUpdate ? (
        <View style={[styles.topCard, { top: insets.top + (showOffline ? 40 : 8) }]} accessibilityRole="alert">
          <View style={styles.updateIcon}>
            <Icon name="sparkles" size={17} color={colors.gold} />
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="bodyBold" tone="inverse" style={{ fontSize: 14 }}>
              Versi baru siap
            </Text>
            <Text variant="small" tone="inverseMuted">
              Progres tidak akan hilang.
            </Text>
          </View>
          <Pressable onPress={() => void applyUpdate()} style={styles.updateBtn} accessibilityRole="button">
            <Text style={styles.updateBtnText}>Muat ulang</Text>
          </Pressable>
          <Pressable onPress={() => setUpdateHidden(true)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Nanti">
            <Icon name="close" size={16} color="rgba(255,255,255,0.6)" />
          </Pressable>
        </View>
      ) : null}

      {showNudge ? (
        <View style={[styles.nudge, { bottom: insets.bottom + TAB_BAR_SPACE }]}>
          <View style={styles.nudgeIcon}>
            <Text style={styles.nudgeIconText}>物語</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="bodyBold" style={{ fontSize: 14 }}>
              Pasang di layar utama
            </Text>
            <Text variant="small" tone="muted">
              Buka lebih cepat, bisa belajar offline
            </Text>
          </View>
          <Pressable onPress={() => setSheetOpen(true)} style={styles.nudgeBtn} accessibilityRole="button">
            <Text style={styles.nudgeBtnText}>Pasang</Text>
          </Pressable>
          <Pressable onPress={dismissInstall} hitSlop={10} accessibilityRole="button" accessibilityLabel="Tutup tawaran pasang">
            <Icon name="close" size={16} color={colors.ink3} />
          </Pressable>
        </View>
      ) : null}

      <InstallAppSheet visible={sheetOpen} onClose={() => setSheetOpen(false)} />
    </>
  );
}

export function PwaLayer() {
  if (Platform.OS !== 'web') return null;
  return <WebPwaLayer />;
}

const styles = StyleSheet.create({
  offlineWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 50 },
  offline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.navy,
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 6,
    opacity: 0.92,
  },
  offlineText: { fontFamily: fonts.semibold, fontSize: 12, color: '#FFFFFF' },
  topCard: {
    position: 'absolute',
    left: 12,
    right: 12,
    zIndex: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.navy,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 10,
    ...shadow.sh2,
  },
  updateIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: 'rgba(242,182,50,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  updateBtn: { backgroundColor: colors.gold, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 7 },
  updateBtnText: { fontFamily: fonts.extrabold, fontSize: 12.5, color: colors.navy },
  nudge: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line2,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 10,
    ...shadow.sh2,
  },
  nudgeIcon: { width: 38, height: 38, borderRadius: 11, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' },
  nudgeIconText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' },
  nudgeBtn: { backgroundColor: colors.red, borderRadius: 99, paddingHorizontal: 14, paddingVertical: 7 },
  nudgeBtnText: { fontFamily: fonts.bold, fontSize: 12.5, color: '#FFFFFF' },
});