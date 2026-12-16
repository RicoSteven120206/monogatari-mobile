import type { GradeKey } from '@/lib/fsrs';
import { colors, fonts, gradeColors, gradeLines } from '@/theme/index';
import { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, Text as RNText, StyleSheet } from 'react-native';
import { FluentEmoji } from '../atoms';

/** Warna menyala saat tombol dipilih (lebih terang dari gradeColors). */
export const GRADE_VIVID: Record<GradeKey, string> = {
  again: '#FF4B3E',
  hard: '#FFA41B',
  good: '#1ECB6C',
  easy: '#2F80FF',
};

export type RateState = 'idle' | 'selected' | 'dimmed';

export type RateButtonProps = {
  grade: GradeKey;
  label: string;          // "Bisa"
  sublabel?: string;      // "3 hari"
  shortcut?: string;      // "3" (pintasan keyboard di web)
  index?: number;         // urutan tombol, untuk animasi muncul bergantian
  state?: RateState;
  onPress: () => void;
};

const native = Platform.OS !== 'web';

export function RateButton({ grade, label, sublabel, index = 0, state = 'idle', onPress }: RateButtonProps) {
  const enter = useRef(new Animated.Value(0)).current;   // 0 → 1 saat muncul
  const press = useRef(new Animated.Value(1)).current;   // skala saat ditekan
  const sel = useRef(new Animated.Value(0)).current;     // 0 → 1 saat dipilih (warna, pakai JS driver)
  const pop = useRef(new Animated.Value(0)).current;     // 0 → 1 saat dipilih (emoji, native driver)
  const dim = useRef(new Animated.Value(1)).current;     // opacity tombol lain

  // animasi muncul
  useEffect(() => {
    Animated.spring(enter, { toValue: 1, delay: index * 70, friction: 6, tension: 90, useNativeDriver: native }).start();
  }, [enter, index]);

  // animasi dipilih / redup
  useEffect(() => {
    if (state === 'selected') {
      Animated.timing(sel, { toValue: 1, duration: 180, easing: Easing.out(Easing.quad), useNativeDriver: false }).start();
      Animated.sequence([
        Animated.timing(pop, { toValue: 1, duration: 260, easing: Easing.out(Easing.back(2)), useNativeDriver: native }),
      ]).start();
    }
    Animated.timing(dim, { toValue: state === 'dimmed' ? 0.38 : 1, duration: 160, useNativeDriver: native }).start();
  }, [state, sel, pop, dim]);

  const selected = state === 'selected';
  const vivid = GRADE_VIVID[grade];

  const bg = sel.interpolate({ inputRange: [0, 1], outputRange: ['#FFFFFF', vivid] });
  const emojiScale = Animated.multiply(
    enter.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }),
    pop.interpolate({ inputRange: [0, 1], outputRange: [1, 1.3] }),
  );
  const emojiRotate = pop.interpolate({ inputRange: [0, 0.35, 0.7, 1], outputRange: ['0deg', '-14deg', '10deg', '0deg'] });

  return (
    <Animated.View
      style={[
        styles.wrap,
        {
          opacity: Animated.multiply(enter, dim),
          transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }, { scale: press }],
        },
      ]}>
      <Pressable
        onPress={onPress}
        disabled={state !== 'idle'}
        onPressIn={() => Animated.spring(press, { toValue: 0.93, friction: 5, tension: 300, useNativeDriver: native }).start()}
        onPressOut={() => Animated.spring(press, { toValue: 1, friction: 4, tension: 200, useNativeDriver: native }).start()}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={sublabel ? `${label}, muncul lagi ${sublabel}` : label}>
        <Animated.View
          style={[
            styles.btn,
            { backgroundColor: bg, borderColor: selected ? vivid : gradeLines[grade] },
            selected && [styles.glow, { shadowColor: vivid }, Platform.OS === 'web' ? ({ boxShadow: `0 0 0 3px ${vivid}40, 0 8px 22px ${vivid}88` } as object) : null],
          ]}>
          <Animated.View style={{ transform: [{ scale: emojiScale }, { rotate: emojiRotate }] }}>
            <FluentEmoji name={grade} size={34} />
          </Animated.View>
          <RNText style={[styles.label, { color: selected ? '#FFFFFF' : gradeColors[grade] }]}>{label}</RNText>
          {sublabel ? <RNText style={[styles.sub, selected && { color: 'rgba(255,255,255,0.9)' }]}>{sublabel}</RNText> : null}
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  btn: {
    borderWidth: 2,
    borderBottomWidth: 5,
    borderRadius: 16,
    paddingTop: 10,
    paddingBottom: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 92,
    gap: 3,
  },
  glow: { shadowOpacity: 0.55, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 10 },
  label: { fontFamily: fonts.extrabold, fontSize: 14, marginTop: 2 },
  sub: { color: colors.ink3, fontFamily: fonts.semibold, fontSize: 11 },
});