import { colors, fonts, fontSize } from '@/theme/index';
import { Text as RNText, StyleSheet, type TextProps as RNTextProps } from 'react-native';

export type TextVariant = 'h1' | 'h2' | 'h3' | 'body' | 'bodyBold' | 'small' | 'label' | 'title';
export type TextTone = 'default' | 'muted' | 'faint' | 'red' | 'green' | 'blue' | 'gold' | 'inverse' | 'inverseMuted' | 'warning' | 'danger';

const TONE: Record<TextTone, string> = {
  default: colors.ink,
  muted: colors.ink2,
  faint: colors.ink3,
  red: colors.red,
  green: colors.green,
  blue: colors.blue,
  gold: colors.gold,
  inverse: '#FFFFFF',
  inverseMuted: colors.premiumMuted,
  warning: colors.warningText,
  danger: colors.danger,
};

export type TextProps = RNTextProps & {
  variant?: TextVariant;
  tone?: TextTone;
  /** warna khusus; utamakan `tone` */
  color?: string;
  align?: 'left' | 'center' | 'right';
};

export function Text({ variant = 'body', tone, color, align, style, ...rest }: TextProps) {
  const t = tone ?? (variant === 'label' ? 'faint' : 'default');
  return (
    <RNText
      {...rest}
      style={[styles[variant], { color: color ?? TONE[t] }, align ? { textAlign: align } : null, style]}
    />
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.extrabold, fontSize: 32, lineHeight: 38, letterSpacing: -0.3 },
  h1: { fontFamily: fonts.extrabold, fontSize: fontSize.h1, lineHeight: 29, letterSpacing: -0.24 },
  h2: { fontFamily: fonts.extrabold, fontSize: fontSize.h2, lineHeight: 26 },
  h3: { fontFamily: fonts.bold, fontSize: fontSize.h3, lineHeight: 21 },
  body: { fontFamily: fonts.regular, fontSize: fontSize.body, lineHeight: 22 },
  bodyBold: { fontFamily: fonts.bold, fontSize: fontSize.body, lineHeight: 22 },
  small: { fontFamily: fonts.regular, fontSize: fontSize.small, lineHeight: 18 },
  label: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize.label,
    lineHeight: 15,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
});