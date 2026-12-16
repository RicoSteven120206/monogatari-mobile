import { GRADES, intervalLabel, type Grade, type GradeKey } from '@/lib/fsrs';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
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

/** Lama tombol terpilih ditampilkan sebelum pindah ke kartu berikutnya. */
const SELECT_MS = 320;

function feel(key: GradeKey) {
  if (Platform.OS === 'web') return;
  const run =
    key === 'easy'
      ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      : Haptics.impactAsync(key === 'again' ? Haptics.ImpactFeedbackStyle.Heavy : key === 'hard' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
  run.catch(() => {});
}

export function RatingBar({ intervals, alreadyRepeated = false, onRate }: RatingBarProps) {
  const [picked, setPicked] = useState<GradeKey | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const pick = (key: GradeKey, grade: Grade) => {
    if (picked) return;
    setPicked(key);
    feel(key);
    timer.current = setTimeout(() => onRate(grade), SELECT_MS);
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {GRADES.map((g, i) => {
          const sub =
            g.key === 'again' && !alreadyRepeated ? 'ulang lagi' : intervals ? intervalLabel(intervals[g.key]) : undefined;
          return (
            <RateButton
              key={g.key}
              grade={g.key}
              label={g.label}
              sublabel={sub}
              shortcut={String(i + 1)}
              index={i}
              state={!picked ? 'idle' : picked === g.key ? 'selected' : 'dimmed'}
              onPress={() => pick(g.key, g.grade)}
            />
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