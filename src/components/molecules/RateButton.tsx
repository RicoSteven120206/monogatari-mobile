import type { GradeKey } from '@/lib/fsrs';
import { fonts, gradeColors, radius } from '@/theme/index';
import { Pressable, Text as RNText, StyleSheet } from 'react-native';

export type RateButtonProps = {
  grade: GradeKey;
  label: string;          // "Bisa"
  sublabel?: string;      // "3 hr"
  shortcut?: string;      // "3" (pintasan keyboard di web)
  onPress: () => void;
};

export function RateButton({ grade, label, sublabel, shortcut, onPress }: RateButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={sublabel ? `${label}, muncul lagi ${sublabel}` : label}
      style={({ pressed }) => [styles.btn, { backgroundColor: gradeColors[grade], opacity: pressed ? 0.85 : 1 }]}>
      <RNText style={styles.label}>{label}</RNText>
      {sublabel ? (
        <RNText style={styles.sub}>
          {shortcut ? `[${shortcut}] ` : ''}
          {sublabel}
        </RNText>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { flex: 1, borderRadius: radius.md, paddingVertical: 10, alignItems: 'center', justifyContent: 'center', minHeight: 54 },
  label: { color: '#FFFFFF', fontFamily: fonts.bold, fontSize: 14 },
  sub: { color: '#FFFFFF', fontFamily: fonts.regular, fontSize: 11, opacity: 0.9, marginTop: 1 },
});