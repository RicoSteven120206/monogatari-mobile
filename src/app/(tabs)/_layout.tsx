import { Icon, type IconName } from '@/components/atoms';
import { useApp } from '@/store/AppStore';
import { colors, fonts } from '@/theme/index';
import { Redirect, Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';

const tabIcon =
  (name: IconName) =>
  ({ color, size }: { color: ColorValue; size: number }) => <Icon name={name} size={size} color={color as string} />;

export default function TabLayout() {
  const { state } = useApp();
  if (!state.profile.onboarded) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.red,
        tabBarInactiveTintColor: colors.ink2,
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 11 },
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line },
        sceneStyle: { backgroundColor: colors.paper },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Beranda', tabBarIcon: tabIcon('home') }} />
      <Tabs.Screen name="belajar" options={{ title: 'Belajar', tabBarIcon: tabIcon('book') }} />
      <Tabs.Screen name="ujian" options={{ title: 'Ujian', tabBarIcon: tabIcon('school') }} />
      <Tabs.Screen name="profil" options={{ title: 'Profil', tabBarIcon: tabIcon('person') }} />
    </Tabs>
  );
}