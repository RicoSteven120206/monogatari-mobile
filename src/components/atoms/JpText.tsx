import { colors } from '@/theme/index';
import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

export type JpTextProps = RNTextProps & {
  size?: number;
  color?: string;
  weight?: 'normal' | 'bold';
  align?: 'left' | 'center' | 'right';
};

export function JpText({ size = 18, color = colors.ink, weight = 'normal', align, style, ...rest }: JpTextProps) {
  return (
    <RNText
      {...rest}
      style={[
        { fontSize: size, lineHeight: Math.round(size * 1.4), color, fontWeight: weight === 'bold' ? '700' : '400' },
        align ? { textAlign: align } : null,
        style,
      ]}
    />
  );
}