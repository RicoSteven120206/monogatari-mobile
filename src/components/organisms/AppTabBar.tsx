// ORGANISM: tab bawah "melayang" berbentuk kapsul (bulat), terinspirasi gaya Instagram terbaru.
// - bar putih sudut bulat penuh, diberi jarak dari tepi kiri/kanan/bawah (tidak menempel)
// - tiap tab: ikon kanji (物 Belajar · 試 Simulasi · 進 Progres · 私 Profil) + teks keterangan di bawahnya
// - tab aktif diberi latar kapsul merah muda, ikon & teks merah
// Dipasang lewat prop `tabBar` dari <Tabs> expo-router.

import { colors, fonts, jpFont, size } from '@/theme/index';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { Pressable, Text as RNText, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Kanji ikon per nama rute. */
const KANJI: Record<string, string> = { index: '物', tes: '試', progres: '進', profil: '私' };

/** Jarak bar dari tepi layar. */
const MARGIN_X = 14;
const MARGIN_BOTTOM = 10;

export function AppTabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    // pembungkus berwarna kertas: bar terlihat melayang dan isi layar tidak tertutup
    <View style={[styles.wrap, { paddingBottom: insets.bottom + MARGIN_BOTTOM }]}>
      <View style={styles.bar}>
        {state.routes.map((route, i) => {
          const focused = state.index === i;
          const opt = descriptors[route.key].options;
          const label = typeof opt.title === 'string' ? opt.title : route.name;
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
              style={styles.tab}>
              {({ pressed }) => (
                <View style={[styles.item, focused && styles.itemOn, pressed && styles.itemPressed]}>
                  <RNText style={[styles.kanji, { color: focused ? colors.red : colors.ink2 }]}>
                    {KANJI[route.name] ?? '・'}
                  </RNText>
                  <RNText style={[styles.label, focused && styles.labelOn]} numberOfLines={1}>
                    {label}
                  </RNText>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.paper,
    paddingHorizontal: MARGIN_X,
    paddingTop: 6,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    maxWidth: size.contentMax - MARGIN_X * 2,
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 6,
    gap: 4,
    // bayangan lembut agar terlihat melayang
    shadowColor: colors.navy,
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  tab: { flex: 1 },
  item: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    paddingVertical: 7,
    minHeight: 52,
    gap: 1,
  },
  itemOn: { backgroundColor: colors.redSoft },
  itemPressed: { transform: [{ scale: 0.95 }] },
  kanji: { fontSize: 19, lineHeight: 24, fontFamily: jpFont, fontWeight: '700' },
  label: { fontFamily: fonts.semibold, fontSize: 11.5, lineHeight: 15, color: colors.ink2 },
  labelOn: { fontFamily: fonts.bold, color: colors.red },
});