import { StyleSheet, View } from 'react-native';
import { Surface, Text } from '../atoms';
import { ProgressRing } from '../molecules';

export type DailyTargetCardProps = {
  minutes: number;
  target: number;
  examLabel: string;          // "JFT-Basic" / "JLPT N4"
  daysLeft: number | null;    // null = tanggal ujian belum diisi
  activeDays7?: number;       // hari aktif dalam 7 hari terakhir
};

export function DailyTargetCard({ minutes, target, examLabel, daysLeft, activeDays7 }: DailyTargetCardProps) {
  const reached = minutes >= target;
  return (
    <Surface row gap={14}>
      <ProgressRing value={minutes} max={target} />
      <View style={styles.body}>
        <Text variant="h3">Target hari ini</Text>
        <Text variant="small" tone={reached ? 'green' : 'muted'}>
          {reached ? 'Target tercapai 🎉' : `Tinggal ${target - minutes} menit lagi`}
        </Text>
        <Text variant="small" style={styles.bold}>
          {examLabel}
          {daysLeft !== null && daysLeft >= 0 ? ` · ${daysLeft} hari lagi` : ''}
        </Text>
        {activeDays7 !== undefined ? (
          <Text variant="small" tone="muted">Aktif {activeDays7} dari 7 hari terakhir</Text>
        ) : null}
      </View>
    </Surface>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: 2 },
  bold: { fontWeight: '700' },
});