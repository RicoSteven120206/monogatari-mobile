import { colors, fonts, jpFont, radius, shadow } from '@/theme/index';
import type { ReactNode } from 'react';
import { Text as RNText, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Button, Text } from '../atoms';
import { ProgressRing } from '../molecules';

export type TodayCardProps = {
  label: string;               // "FLASHCARD HARI INI · TAHAP 1"
  title: string;
  text?: string;
  ring?: { done: number; max: number };
  action?: { title: string; onPress: () => void };
  children?: ReactNode;
};

export function TodayCard({ label, title, text, ring, action, children }: TodayCardProps) {
  return (
    <View style={styles.card}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="today" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={colors.navy2} />
            <Stop offset="1" stopColor={colors.navy} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#today)" />
      </Svg>
      <RNText style={styles.mark} accessible={false}>覚</RNText>

      <View style={styles.row1}>
        <Text variant="label" color="rgba(255,255,255,0.7)" style={styles.label}>{label}</Text>
        {ring ? <ProgressRing value={ring.done} max={ring.max} unit="" size={52} variant="dark" /> : null}
      </View>
      <Text variant="h2" tone="inverse">{title}</Text>
      {text ? <Text variant="body" color="rgba(255,255,255,0.85)" style={styles.text}>{text}</Text> : null}
      {children}
      {action ? <Button title={action.title} kind="light" onPress={action.onPress} style={styles.btn} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    padding: 18,
    paddingTop: 16,
    overflow: 'hidden',
    gap: 6,
    backgroundColor: colors.navy,
    ...shadow.today,
  },
  mark: {
    position: 'absolute',
    right: -18,
    bottom: -38,
    fontSize: 140,
    lineHeight: 160,
    color: 'rgba(255,255,255,0.06)',
    fontFamily: jpFont,
    fontWeight: '900',
  },
  row1: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 52 },
  label: { flex: 1, fontFamily: fonts.extrabold, fontSize: 11 },
  text: { fontSize: 14, lineHeight: 20 },
  btn: { marginTop: 10 },
});