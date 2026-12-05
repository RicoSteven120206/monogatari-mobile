import { colors, fonts, radius } from '@/theme/index';
import { Text as RNText, StyleSheet, View } from 'react-native';

export type PillTone = 'neutral' | 'red' | 'green' | 'blue' | 'yellow' | 'dark' | 'premium';

const TONES: Record<PillTone, { bg: string; fg: string }> = {
  neutral: { bg: colors.muted, fg: colors.ink },
  red: { bg: colors.redSoft, fg: colors.red },
  green: { bg: colors.greenSoft, fg: colors.green },
  blue: { bg: colors.bunpoSoft, fg: colors.bunpo },
  yellow: { bg: colors.kotobaSoft, fg: colors.kotobaText },
  dark: { bg: colors.ink, fg: '#FFFFFF' },
  premium: { bg: colors.premium, fg: colors.gold },
};

export type PillProps = { text: string; tone?: PillTone };

export function Pill({ text, tone = 'neutral' }: PillProps) {
  const t = TONES[tone];
  return (
    <View style={[styles.pill, { backgroundColor: t.bg }]}>
      <RNText style={[styles.text, { color: t.fg }]} numberOfLines={1}>
        {text}
      </RNText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 3, alignSelf: 'flex-start' },
  text: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.2 },
});