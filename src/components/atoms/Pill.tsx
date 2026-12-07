import { colors, fonts, radius } from '@/theme/index';
import { StyleSheet, Text, View } from 'react-native';

export type PillTone = 'neutral' | 'red' | 'green' | 'blue' | 'yellow' | 'dark' | 'premium' | 'hot' | 'white';

const TONES: Record<PillTone, { bg: string; fg: string; border?: string }> = {
  neutral: { bg: colors.muted, fg: colors.ink2 },
  red: { bg: colors.redSoft, fg: colors.red },
  green: { bg: colors.greenSoft, fg: colors.green },
  blue: { bg: colors.blueSoft, fg: colors.blue },
  yellow: { bg: colors.kotoba, fg: colors.ink },
  dark: { bg: colors.navy, fg: '#FFFFFF' },
  premium: { bg: colors.hotBg, fg: colors.hotText, border: colors.hotLine },
  hot: { bg: colors.hotBg, fg: colors.hotText, border: colors.hotLine },
  white: { bg: '#FFFFFF', fg: colors.ink, border: colors.line },
};

export type PillProps = { text: string; tone?: PillTone; size?: 'sm' | 'md' };

export function Pill({ text, tone = 'neutral', size = 'sm' }: PillProps) {
  const t = TONES[tone];
  const md = size === 'md';
  return (
    <View
      style={[
        styles.pill,
        md && styles.md,
        { backgroundColor: t.bg, borderColor: t.border ?? t.bg, borderWidth: t.border ? 1 : 0 },
      ]}>
      <Text style={[styles.text, md && styles.textMd, { color: t.fg }]} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 4, alignSelf: 'flex-start' },
  md: { paddingHorizontal: 12, paddingVertical: 7 },
  text: { fontFamily: fonts.semibold, fontSize: 11.5, lineHeight: 15 },
  textMd: { fontFamily: fonts.extrabold, fontSize: 13, lineHeight: 17 },
});