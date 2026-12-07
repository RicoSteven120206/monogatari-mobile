import { colors } from '@/theme/index';
import { StyleSheet, View } from 'react-native';

export type ProgressBarProps = {
  value: number;           // 0..1
  color?: string;
  height?: number;
  marker?: number;         // 0..1, garis penanda (mis. batas lulus)
  label?: string;          // untuk pembaca layar, contoh "3 dari 8 soal"
};

export function ProgressBar({ value, color = colors.red, height = 12, marker, label }: ProgressBarProps) {
  const pct = Math.min(1, Math.max(0, value)) * 100;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}
      style={[styles.track, { height, borderRadius: height * 0.75 }]}>
      <View style={[styles.fill, { width: `${pct}%`, backgroundColor: color, borderRadius: height * 0.75 }]}>
        {height >= 10 && pct > 6 ? <View style={styles.shine} /> : null}
      </View>
      {marker !== undefined ? <View style={[styles.marker, { left: `${marker * 100}%`, height }]} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { backgroundColor: colors.line, overflow: 'hidden', flex: 1 },
  fill: { height: '100%' },
  shine: { position: 'absolute', left: 6, right: 6, top: 3, height: 3, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.35)' },
  marker: { position: 'absolute', width: 2, marginLeft: -1, backgroundColor: colors.ink, borderRadius: 1 },
});