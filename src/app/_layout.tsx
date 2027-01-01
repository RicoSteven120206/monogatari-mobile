// LAYOUT UTAMA: font, splash screen, provider (konten → state), sinkron otomatis, dan daftar layar.
//
// Alur buka aplikasi:
// 1. Splash native (gambar stempel dari app.json) tampil selama font dimuat.
// 2. Setelah font siap, <AnimatedSplash> menggantikan splash native di posisi yang sama
//    lalu menjalankan animasi seperti APK.
// 3. Saat data tersimpan + konten siap, Stack (layar aplikasi) dipasang di belakang splash.
// 4. Splash memudar → pengguna langsung melihat Beranda / Onboarding.
// Versi DEMO (EXPO_PUBLIC_DEMO=true) menampilkan pita kecil "DEMO" di pojok kanan atas.
// Versi WEB (PWA): <PwaLayer> menambahkan banner versi baru, pil offline, tawaran "Pasang aplikasi",
// dan peringatan saat tab ditutup ketika simulasi berjalan. Di Android/iOS komponen ini tidak menggambar apa pun.
// v8 · Paket C — MODE UJI COBA (EXPO_PUBLIC_USER_TEST=true): <UserTestGate> menjaga alamat (hanya langkah
// yang sudah terbuka) dan menampilkan chip "UJI x/8". Layar uji coba ada di folder app/uji/.

import { AnimatedSplash, PwaLayer, SPLASH_BG, UserTestGate } from '@/components/organisms';
import { ENV } from '@/config/env';
import { useSync } from '@/hooks/useSync';
import { ToastProvider } from '@/hooks/useToast';
import { AppProvider, useApp } from '@/store/AppStore';
import { ContentProvider, useContentStore } from '@/store/ContentStore';
import { colors, fonts } from '@/theme/index';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

// Splash native tetap tampil sampai AnimatedSplash memanggil hideAsync.
void SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ duration: 0, fade: false });

/** Menjalankan sinkron otomatis di latar belakang (tidak menampilkan apa pun). */
function AutoSync() {
  useSync({ auto: true });
  return null;
}

/** Pita "DEMO" (hanya versi demo). Tidak bisa diketuk, jadi tidak menghalangi tombol di bawahnya. */
function DemoRibbon() {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="none" style={[styles.ribbon, { top: insets.top + 4 }]}>
      <Text style={styles.ribbonText}>DEMO</Text>
    </View>
  );
}

function RootStack() {
  const { hydrated } = useApp();
  const { ready: contentReady } = useContentStore();
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  const fontsReady = fontsLoaded || !!fontError;
  const appReady = hydrated && contentReady && fontsReady;
  const [splashDone, setSplashDone] = useState(false);
  const onSplashDone = useCallback(() => setSplashDone(true), []);

  // Font belum siap: jangan gambar apa pun, splash native masih terlihat.
  if (!fontsReady) return null;

  return (
    <View style={{ flex: 1, backgroundColor: SPLASH_BG }}>
      {appReady && (
        <>
          <AutoSync />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.paper }, animation: 'slide_from_right' }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
            <Stack.Screen name="masuk" options={{ presentation: 'modal' }} />
            <Stack.Screen name="flashcard" options={{ gestureEnabled: false }} />
            <Stack.Screen name="materi/[id]" />
            <Stack.Screen name="cerita/[id]" />
            <Stack.Screen name="latihan/[id]" options={{ gestureEnabled: false }} />
            <Stack.Screen name="simulasi" options={{ gestureEnabled: false }} />
            <Stack.Screen name="premium" options={{ presentation: 'modal' }} />
            <Stack.Screen name="tiket" options={{ presentation: 'modal' }} />
            <Stack.Screen name="audio-tes" />
            <Stack.Screen name="pengaturan" />
            <Stack.Screen name="kosakata" />
            <Stack.Screen name="huruf" />
            <Stack.Screen name="backend-tes" />
            <Stack.Screen name="sesi/[id]" options={{ gestureEnabled: false }} />
            <Stack.Screen name="sesi/cerita/[id]" />
            <Stack.Screen name="uji/intro" options={{ animation: 'fade', gestureEnabled: false }} />
            <Stack.Screen name="uji/kartu" options={{ gestureEnabled: false }} />
            <Stack.Screen name="uji/selesai" options={{ animation: 'fade', gestureEnabled: false }} />
          </Stack>
          {ENV.demo ? <DemoRibbon /> : null}
          {ENV.userTest ? <UserTestGate /> : null}
          <PwaLayer />
        </>
      )}
      {!splashDone && <AnimatedSplash ready={appReady} onDone={onSplashDone} />}
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ContentProvider>
        <AppProvider>
          <ToastProvider>
            <StatusBar style="dark" />
            <RootStack />
          </ToastProvider>
        </AppProvider>
      </ContentProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  ribbon: {
    position: 'absolute',
    right: 8,
    backgroundColor: colors.navy,
    borderRadius: 99,
    paddingHorizontal: 8,
    paddingVertical: 2,
    opacity: 0.85,
  },
  ribbonText: { color: '#FFFFFF', fontFamily: fonts.extrabold, fontSize: 10, letterSpacing: 1 },
});