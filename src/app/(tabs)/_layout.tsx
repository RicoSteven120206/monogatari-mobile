// TAB BAWAH bergaya APK: 物 Belajar · 試 Simulasi Tes · 進 Progres.
// v6: tab "Tes" berganti nama menjadi "Simulasi Tes" (v6.1: simulasi lengkap; 1 tiket = 1 kali simulasi).
// v7: tab ke-4 "Profil" (私): akun, langganan, perangkat aktif, tiket, tanggal ujian, keluar.
//     Label "Simulasi Tes" dipendekkan jadi "Simulasi" supaya muat 4 tab.
// v8 · Paket B: WEB DESKTOP (≥ 1024 px) memakai MENU SAMPING (SideNav) di kiri, bukan tab bawah.
//     HP, tablet, dan web sempit tetap memakai tab bawah kapsul (AppTabBar).
// Pengaturan lengkap tetap dibuka dari tombol ⚙ di Beranda atau menu Profil → /pengaturan.
// Pengguna yang belum onboarding diarahkan ke layar onboarding dulu.

import { AppTabBar, SideNav } from '@/components/organisms';
import { useIsDesktop } from '@/hooks/useLayoutMode';
import { useApp } from '@/store/AppStore';
import { colors } from '@/theme/index';
import { Redirect, Tabs } from 'expo-router';

export default function TabLayout() {
  const { state } = useApp();
  const desktop = useIsDesktop();
  if (!state.profile.onboarded) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      tabBar={(props) => (desktop ? <SideNav {...props} /> : <AppTabBar {...props} />)}
      screenOptions={{
        headerShown: false,
        tabBarPosition: desktop ? 'left' : 'bottom',
        sceneStyle: { backgroundColor: colors.paper },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Belajar' }} />
      <Tabs.Screen name="tes" options={{ title: 'Simulasi' }} />
      <Tabs.Screen name="progres" options={{ title: 'Progres' }} />
      <Tabs.Screen name="profil" options={{ title: 'Profil' }} />
    </Tabs>
  );
}