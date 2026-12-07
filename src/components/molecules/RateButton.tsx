import type { GradeKey } from '@/lib/fsrs';
import { colors, fonts, gradeColors, gradeLines } from '@/theme/index';
import { Pressable, Text as RNText, StyleSheet, View } from 'react-native';

export type RateButtonProps = {
  grade: GradeKey;
  label: string;          // "Bisa"
  sublabel?: string;      // "3 hari"
  shortcut?: string;      // "3" (pintasan keyboard di web)
  onPress: () => void;
};

export function RateButton({ grade, label, sublabel, onPress }: RateButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={sublabel ? `${label}, muncul lagi ${sublabel}` : label}
      style={styles.wrap}>
      {({ pressed }) => (
        <View style={{ paddingTop: pressed ? 3 : 0 }}>
          <View
            style={[
              styles.btn,
              { borderColor: gradeLines[grade], borderBottomWidth: pressed ? 2 : 5 },
            ]}>
            <RNText style={[styles.label, { color: gradeColors[grade] }]}>{label}</RNText>
            {sublabel ? <RNText style={styles.sub}>{sublabel}</RNText> : null}
          </View>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  btn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
  },
  label: { fontFamily: fonts.extrabold, fontSize: 14 },
  sub: { color: colors.ink3, fontFamily: fonts.semibold, fontSize: 11, marginTop: 2 },
});