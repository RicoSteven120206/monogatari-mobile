// ORGANISM (v8 · Paket B): MENU SAMPING untuk web desktop (≥ 1024 px), pengganti tab bawah kapsul.
// - atas  : cap 物語 + nama aplikasi + target ujian
// - tengah: 4 menu (物 Belajar · 試 Simulasi · 進 Progres · 私 Profil), menu aktif berlatar merah muda
// - bawah : streak, hitung mundur ujian (jika diisi), pintasan Pengaturan, petunjuk keyboard
// Dipasang dari (tabs)/_layout.tsx lewat prop `tabBar` dengan tabBarPosition 'left'.

import { SIDENAV_WIDTH } from '@/hooks/useLayoutMode';
import { useApp } from '@/store/AppStore';
import { daysToExam, streak } from '@/store/selectors';
import { colors, fonts, jpFont } from '@/theme/index';
import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { Pressable, Text as RNText, StyleSheet, View } from 'react-native';
import { Icon, Text } from '../atoms';

/** Kanji ikon & keterangan per nama rute. */
const ITEMS: Record<string, { kanji: string; hint: string }> = {
  index: { kanji: '物', hint: 'Hari ini & peta belajar' },
  tes: { kanji: '試', hint: 'JFT-Basic & mini tes' },
  progres: { kanji: '進', hint: 'Kartu & kosakata' },
  profil: { kanji: '私', hint: 'Akun & langganan' },
};

export function SideNav({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const app = useApp();
  const days = daysToExam(app.state);
  const fire = streak(app.state);

  return (
    <View style={styles.nav} accessibilityRole="tablist">
      <View style={styles.brand}>
        <View style={styles.seal}>
          <RNText style={styles.sealText}>物語</RNText>
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="h3">Monogatari</Text>
          <Text variant="small" tone="muted">
            Persiapan JFT-Basic
          </Text>
        </View>
      </View>

      <View style={styles.items}>
        {state.routes.map((route, i) => {
          const focused = state.index === i;
          const opt = descriptors[route.key].options;
          const label = typeof opt.title === 'string' ? opt.title : route.name;
          const item = ITEMS[route.name] ?? { kanji: '・', hint: '' };
          const onPress = () => {
            const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !e.defaultPrevented) navigateToTab(route.key);
          };
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                styles.item,
                focused ? styles.itemOn : hovered ? styles.itemHover : null,
                pressed && { opacity: 0.85 },
              ]}>
              <View style={[styles.kanjiBox, focused && styles.kanjiBoxOn]}>
                <RNText style={[styles.kanji, { color: focused ? '#FFFFFF' : colors.ink2 }]}>{item.kanji}</RNText>
              </View>
              <View style={{ flex: 1 }}>
                <RNText style={[styles.label, focused && { color: colors.red }]}>{label}</RNText>
                <RNText style={styles.hint} numberOfLines={1}>
                  {item.hint}
                </RNText>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={{ flex: 1 }} />

      <View style={styles.card}>
        <View style={styles.cardRow}>
          <RNText style={styles.fire}>🔥</RNText>
          <View style={{ flex: 1 }}>
            <Text variant="bodyBold">{fire} hari beruntun</Text>
            <Text variant="small" tone="muted">
              {days !== null && days >= 0 ? `${days} hari menuju JFT-Basic` : 'Tanggal ujian belum diatur'}
            </Text>
          </View>
        </View>
      </View>

      <Pressable onPress={() => router.push('/pengaturan')} accessibilityRole="link" style={styles.settings}>
        <Icon name="settings-outline" size={17} color={colors.ink2} />
        <Text variant="small" style={styles.settingsText}>
          Pengaturan
        </Text>
      </Pressable>
      <Text variant="small" tone="faint" style={styles.keys}>
        Flashcard: 1–4 jawab · H petunjuk · Enter lanjut
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  nav: {
    width: SIDENAV_WIDTH,
    backgroundColor: '#FFFFFF',
    borderRightWidth: 1,
    borderRightColor: colors.line,
    paddingHorizontal: 14,
    paddingTop: 22,
    paddingBottom: 16,
    gap: 8,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 6, marginBottom: 14 },
  seal: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-4deg' }],
  },
  sealText: { color: '#FFFFFF', fontFamily: jpFont, fontSize: 16, fontWeight: '800' },
  items: { gap: 4 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 9 },
  itemOn: { backgroundColor: colors.redSoft },
  itemHover: { backgroundColor: colors.muted },
  kanjiBox: { width: 36, height: 36, borderRadius: 11, backgroundColor: colors.muted, alignItems: 'center', justifyContent: 'center' },
  kanjiBoxOn: { backgroundColor: colors.red },
  kanji: { fontFamily: jpFont, fontSize: 17, fontWeight: '700' },
  label: { fontFamily: fonts.extrabold, fontSize: 14.5, color: colors.ink },
  hint: { fontFamily: fonts.medium, fontSize: 11.5, color: colors.ink3 },
  card: { backgroundColor: colors.paper, borderRadius: 14, borderWidth: 1, borderColor: colors.line, padding: 12 },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  fire: { fontSize: 22 },
  settings: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingVertical: 8 },
  settingsText: { fontFamily: fonts.bold, color: colors.ink2 },
  keys: { paddingHorizontal: 10, fontSize: 11 },
});