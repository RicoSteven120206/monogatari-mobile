import { colors, radius, shadow } from '@/theme/index';
import { StyleSheet, View } from 'react-native';
import { Text } from '../atoms';

export type PhaseGridProps = {
  phases: { title: string; sub: string }[];
  current?: number; // indeks 0..2
};

export function PhaseGrid({ phases, current }: PhaseGridProps) {
  return (
    <View style={styles.grid}>
      {phases.map((p, i) => {
        const on = i === current;
        return (
          <View key={p.title} style={[styles.cell, on && styles.on]} accessibilityLabel={`${p.title} ${p.sub}${on ? ', sedang berjalan' : ''}`}>
            <Text variant="bodyBold" style={styles.title} color={on ? colors.red : colors.ink}>{p.title}</Text>
            <Text variant="small" style={styles.sub} color={on ? colors.red : colors.ink2}>{p.sub}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', gap: 8 },
  cell: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingVertical: 9,
    paddingHorizontal: 10,
    ...shadow.sh1,
  },
  on: { borderColor: colors.red, backgroundColor: colors.redSoft },
  title: { fontSize: 13, lineHeight: 17 },
  sub: { fontSize: 12, lineHeight: 15 },
});