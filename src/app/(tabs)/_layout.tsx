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
      <Tabs.Screen name="tes" options={{ title: 'Tes' }} />
      <Tabs.Screen name="progres" options={{ title: 'Progres' }} />
    </Tabs>
  );
}