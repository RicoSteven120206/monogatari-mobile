// ORGANISM (v8): indikator kartu 4 tingkat (Lupa · Sulit · Bisa · Mudah) — HANYA TAMPILAN.
// Tingkat yang tercapai menyala dengan warna penilaian proyek (theme gradeColors), sisanya redup.
// Pengguna tidak bisa memilih; nilainya dihitung otomatis dari cara menjawab (lib/flashQuiz.gradeFor).
// `change` (opsional) menampilkan perubahan dari penilaian sebelumnya, mis. "Bisa → Mudah · naik".

import type { GradeKey } from '@/lib/fsrs';
import { INDICATOR_EMOJI, INDICATOR_LABEL, INDICATOR_ORDER } from '@/store/cardSelectors';
import { colors, fonts, gradeColors, gradeLines } from '@/theme/index';
import { StyleSheet, View } from 'react-native';
import { Icon, Text } from '../atoms';

export type GradeMeterProps = {
  value: GradeKey;
  compact?: boolean;
  change?: { from: GradeKey; to: GradeKey; up: boolean } | null;
  /** judul kecil di atas meter, bawaan "INDIKATOR KARTU" */
  title?: string | null;
};

export function GradeMeter({ value, compact = false, change, title = 'INDIKATOR KARTU' }: GradeMeterProps) {
  return (
    <View style={{ gap: 6 }} accessibilityRole="text" accessibilityLabel={`Indikator kartu: ${INDICATOR_LABEL[value]}`}>
      {title !== null || change ? (
        <View style={styles.head}>
          {title !== null ? <Text variant="label">{title}</Text> : <View />}
          {change ? (
            <View style={styles.change}>
              <Text variant="small" style={[styles.changeText, { color: gradeColors[change.from] }]}>{INDICATOR_LABEL[change.from]}</Text>
              <Icon name="arrow-forward" size={13} color={change.up ? colors.green : colors.red} />
              <Text variant="small" style={[styles.changeText, { color: gradeColors[change.to] }]}>{INDICATOR_LABEL[change.to]}</Text>
              <View style={[styles.tag, { backgroundColor: change.up ? colors.greenSoft : colors.redSoft }]}>
                <Text variant="small" style={[styles.tagText, { color: change.up ? colors.green : colors.red }]}>{change.up ? 'naik' : 'turun'}</Text>
              </View>
            </View>
          ) : null}
        </View>
      ) : null}
      <View style={styles.row}>
        {INDICATOR_ORDER.map((k) => {
          const on = k === value;
          return (
            <View
              key={k}
              style={[
                styles.cell,
                compact && styles.cellCompact,
                on ? { backgroundColor: gradeColors[k], borderColor: gradeLines[k] } : styles.off,
              ]}>
              <Text style={[styles.emoji, compact && { fontSize: 15 }, !on && { opacity: 0.35 }]}>{INDICATOR_EMOJI[k]}</Text>
              <Text variant="small" style={[styles.label, { color: on ? '#FFFFFF' : colors.ink3 }, compact && { fontSize: 11.5 }]}>
                {INDICATOR_LABEL[k]}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  row: { flexDirection: 'row', gap: 6 },
  cell: { flex: 1, alignItems: 'center', borderRadius: 12, borderWidth: 2, paddingVertical: 8, gap: 2 },
  cellCompact: { paddingVertical: 6, borderRadius: 10 },
  off: { backgroundColor: colors.muted, borderColor: colors.muted },
  emoji: { fontSize: 17, lineHeight: 21 },
  label: { fontFamily: fonts.extrabold, fontSize: 12.5 },
  change: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  changeText: { fontFamily: fonts.extrabold, fontSize: 12 },
  tag: { borderRadius: 99, paddingHorizontal: 7, paddingVertical: 1 },
  tagText: { fontFamily: fonts.extrabold, fontSize: 11 },
});