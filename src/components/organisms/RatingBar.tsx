import { GRADES, intervalLabel, type Grade, type GradeKey } from '@/lib/fsrs';
import { Platform, StyleSheet, View } from 'react-native';
import { Text } from '../atoms';
import { RateButton } from '../molecules';

export type RatingBarProps = {
  /** jumlah hari untuk tiap tombol (dari previewIntervals); null = belum dihitung */
  intervals: Record<GradeKey, number> | null;
  /** true jika kartu ini sudah pernah "Lupa" di sesi ini (tidak diulang lagi) */
  alreadyRepeated?: boolean;
  onRate: (grade: Grade) => void;
};

export function RatingBar({ intervals, alreadyRepeated = false, onRate }: RatingBarProps) {
  const web = Platform.OS === 'web';
  return (
    <View style={styles.wrap}>
      <Text variant="small" tone="muted" align="center">Seberapa ingat?</Text>
      <View style={styles.row}>
        {GRADES.map((g, i) => {
          const sub =
            g.key === 'again' && !alreadyRepeated ? 'ulang' : intervals ? intervalLabel(intervals[g.key]) : undefined;
          return (
            <RateButton
              key={g.key}
              grade={g.key}
              label={g.label}
              sublabel={sub}
              shortcut={web ? String(i + 1) : undefined}
              onPress={() => onRate(g.grade)}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  row: { flexDirection: 'row', gap: 6 },
});