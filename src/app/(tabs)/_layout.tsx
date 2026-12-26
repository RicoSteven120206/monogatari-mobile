// TAB BAWAH bergaya APK: 物 Belajar · 試 Simulasi Tes · 進 Progres.
// v6: tab "Tes" berganti nama menjadi "Simulasi Tes" (isinya simulasi lengkap + tryout per jenis dengan tiket).
// Pengaturan (akun, langganan, profil) dibuka dari tombol ⚙ di Beranda → /pengaturan.
// Pengguna yang belum onboarding diarahkan ke layar onboarding dulu.

import { AppTabBar } from '@/components/organisms';
import { useApp } from '@/store/AppStore';
import { colors } from '@/theme/index';
import { Redirect, Tabs } from 'expo-router';

export default function TabLayout() {
  const { state } = useApp();
  if (!state.profile.onboarded) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      tabBar={(props) => <AppTabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.paper } }}>
      <Tabs.Screen name="index" options={{ title: 'Belajar' }} />
      <Tabs.Screen name="tes" options={{ title: 'Simulasi Tes' }} />
      <Tabs.Screen name="progres" options={{ title: 'Progres' }} />
    </Tabs>
  );
}