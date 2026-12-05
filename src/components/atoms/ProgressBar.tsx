import { colors } from '@/theme/index';
import { StyleSheet, View } from 'react-native';

export type ProgressBarProps = {
  value: number;
  color?: string;
  height?: number;
  marker?: number;
  label?: string; // untuk pembaca layar, contoh "3 dari 8 soal"
};

const clamp = (n: number) => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0));

export function ProgressBar({ value, color = colors.red, height = 7, marker, label }: ProgressBarProps) {
  const v = clamp(value);
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }}
      style={{ height: Math.max(height, marker !== undefined ? height + 8 : height), justifyContent: 'center' }}>
      <View style={[styles.track, { height, borderRadius: height }]}>
        <View style={{ width: `${v * 100}%`, height: '100%', backgroundColor: color, borderRadius: height }} />
      </View>
      {marker !== undefined ? (
        <View style={[styles.marker, { left: `${clamp(marker) * 100}%`, height: height + 8 }]} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { backgroundColor: colors.muted, overflow: 'hidden' },
  marker: { position: 'absolute', width: 2, marginLeft: -1, backgroundColor: colors.ink, borderRadius: 1 },
});