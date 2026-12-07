import { useSync } from '@/hooks/useSync';
import { ToastProvider } from '@/hooks/useToast';
import { AppProvider, useApp } from '@/store/AppStore';
import { ContentProvider, useContentStore } from '@/store/ContentStore';
import { colors } from '@/theme/index';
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
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

void SplashScreen.preventAutoHideAsync().catch(() => {});

/** Menjalankan sinkron otomatis di latar belakang (tidak menampilkan apa pun). */
function AutoSync() {
  useSync({ auto: true });
  return null;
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
  const ready = hydrated && contentReady && (fontsLoaded || !!fontError);

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper }}>
        <ActivityIndicator color={colors.red} />
      </View>
    );
  }

  return (
    <>
      <AutoSync />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.paper }, animation: 'slide_from_right' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
        <Stack.Screen name="masuk" options={{ presentation: 'modal' }} />
        <Stack.Screen name="flashcard" options={{ gestureEnabled: false }} />
        <Stack.Screen name="materi/[id]" />
        <Stack.Screen name="cerita/[id]" />
        <Stack.Screen name="simulasi" options={{ gestureEnabled: false }} />
        <Stack.Screen name="premium" options={{ presentation: 'modal' }} />
        <Stack.Screen name="pengaturan" />
      </Stack>
    </>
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