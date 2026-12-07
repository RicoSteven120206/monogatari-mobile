import { colors } from '@/theme/index';
import { Pressable, StyleSheet, Text } from 'react-native';

export function CloseButton({ onPress, label = 'Tutup', icon = '×' }: { onPress: () => void; label?: string; icon?: '×' | '‹' }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => [styles.x, pressed && { backgroundColor: colors.line2 }]}>
      <Text style={styles.t}>{icon}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  x: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F2EEE5', alignItems: 'center', justifyContent: 'center' },
  t: { fontSize: 26, lineHeight: 30, color: colors.ink2, marginTop: -2 },
});