import { GRADES, intervalLabel, type Grade, type GradeKey } from '@/lib/fsrs';
import { StyleSheet, View } from 'react-native';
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
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {GRADES.map((g, i) => {
          const sub =
            g.key === 'again' && !alreadyRepeated ? 'ulang lagi' : intervals ? intervalLabel(intervals[g.key]) : undefined;
          return (
            <RateButton key={g.key} grade={g.key} label={g.label} sublabel={sub} shortcut={String(i + 1)} onPress={() => onRate(g.grade)} />
          );
        })}
      </View>
      <Text variant="small" tone="faint" align="center" style={styles.note}>
        Angka di bawah tombol = kapan kartu muncul lagi (dihitung FSRS).
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6, marginTop: 18 },
  row: { flexDirection: 'row', gap: 8 },
  note: { fontSize: 12, marginTop: 4 },
});