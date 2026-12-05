import { colors, fonts, fontSize } from '@/theme/index';
import { Text as RNText, StyleSheet, type TextProps as RNTextProps } from 'react-native';

export type TextVariant = 'h1' | 'h2' | 'h3' | 'body' | 'bodyBold' | 'small' | 'label';
export type TextTone = 'default' | 'muted' | 'red' | 'green' | 'blue' | 'gold' | 'inverse' | 'inverseMuted' | 'warning';

const TONE: Record<TextTone, string> = {
  default: colors.ink,
  muted: colors.ink2,
  red: colors.red,
  green: colors.green,
  blue: colors.bunpo,
  gold: colors.gold,
  inverse: '#FFFFFF',
  inverseMuted: colors.premiumMuted,
  warning: colors.warningText,
};

export type TextProps = RNTextProps & {
  variant?: TextVariant;
  tone?: TextTone;
  /** warna khusus; utamakan `tone` */
  color?: string;
  align?: 'left' | 'center' | 'right';
};

export function Text({ variant = 'body', tone = 'default', color, align, style, ...rest }: TextProps) {
  return (
    <RNText
      {...rest}
      style={[styles[variant], { color: color ?? TONE[tone] }, align ? { textAlign: align } : null, style]}
    />
  );
}

const styles = StyleSheet.create({
  h1: { fontFamily: fonts.extrabold, fontSize: fontSize.h1, lineHeight: 30, letterSpacing: -0.3 },
  h2: { fontFamily: fonts.bold, fontSize: fontSize.h2, lineHeight: 24 },
  h3: { fontFamily: fonts.bold, fontSize: fontSize.h3, lineHeight: 20 },
  body: { fontFamily: fonts.regular, fontSize: fontSize.body, lineHeight: 20 },
  bodyBold: { fontFamily: fonts.semibold, fontSize: fontSize.body, lineHeight: 20 },
  small: { fontFamily: fonts.regular, fontSize: fontSize.small, lineHeight: 18 },
  label: {
    fontFamily: fonts.bold,
    fontSize: fontSize.label,
    lineHeight: 14,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
});