import { colors, fonts, jpFont, radius, shadow } from '@/theme/index';
import { Pressable, Text as RNText, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

export type CategoryDonutProps = {
  label: string;     // "Hiragana"
  jp: string;        // "ひらがな"
  total: number;
  learning: number;
  mature: number;
  sub: string;
  onPress?: () => void;
};

const SIZE = 66;
const STROKE = 8;
const R = (SIZE - STROKE) / 2;
const C = 2 * Math.PI * R;

export function CategoryDonut({ label, jp, total, learning, mature, sub, onPress }: CategoryDonutProps) {
  const known = learning + mature;
  const pct = Math.round((known / Math.max(1, total)) * 100);
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${label}: ${pct} persen, ${known} dari ${total}, ${mature} dikuasai`}
      style={({ pressed }) => [styles.card, pressed && { transform: [{ scale: 0.98 }] }]}>
      <View style={styles.ring}>
        <Svg width={SIZE} height={SIZE}>
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={colors.line} strokeWidth={STROKE} fill="none" />
          {known > 0 ? (
            <Circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={R}
              stroke={colors.redLine}
              strokeWidth={STROKE}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={`${(C * known) / total} ${C}`}
              transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
            />
          ) : null}
          {mature > 0 ? (
            <Circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={R}
              stroke={colors.red}
              strokeWidth={STROKE}
              fill="none"
              strokeDasharray={`${(C * mature) / total} ${C}`}
              transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
            />
          ) : null}
        </Svg>
        <RNText style={styles.pct}>{pct}%</RNText>
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <RNText style={styles.label} numberOfLines={1}>{label}</RNText>
        <RNText style={styles.jp}>{jp}</RNText>
        <RNText style={styles.count}>{known}/{total}</RNText>
        <RNText style={styles.sub} numberOfLines={2}>{sub}</RNText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: 12,
    ...shadow.sh1,
  },
  ring: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  pct: { position: 'absolute', fontFamily: fonts.extrabold, fontSize: 14, color: colors.ink },
  label: { fontFamily: fonts.extrabold, fontSize: 14, color: colors.ink },
  jp: { fontFamily: jpFont, fontSize: 11, color: colors.ink3 },
  count: { fontFamily: fonts.extrabold, fontSize: 12.5, color: colors.ink, marginTop: 2 },
  sub: { fontFamily: fonts.regular, fontSize: 10.5, lineHeight: 14, color: colors.ink2 },
});