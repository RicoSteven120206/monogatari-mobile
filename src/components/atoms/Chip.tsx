import { colors, fonts } from '@/theme/index';
import { Pressable, StyleSheet, Text } from 'react-native';

export type ChipProps = { label: string; selected?: boolean; onPress?: () => void };

export function Chip({ label, selected = false, onPress }: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected, checked: selected }}
      accessibilityLabel={label}
      style={({ pressed }) => [styles.chip, selected && styles.sel, pressed && { transform: [{ scale: 0.97 }] }]}>
      <Text style={[styles.text, selected && styles.textSel]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderWidth: 1.5,
    borderColor: colors.line2,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 16,
    minHeight: 44,
    justifyContent: 'center',
  },
  sel: { backgroundColor: colors.navy, borderColor: colors.navy },
  text: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  textSel: { color: '#FFFFFF' },
});