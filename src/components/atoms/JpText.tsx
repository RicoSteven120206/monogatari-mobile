import { colors, jpFont } from '@/theme/index';
import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

export type JpTextProps = RNTextProps & {
  size?: number;
  color?: string;
  weight?: 'normal' | 'medium' | 'bold' | 'black';
  align?: 'left' | 'center' | 'right';
};

const WEIGHT = { normal: '400', medium: '500', bold: '700', black: '900' } as const;

export function JpText({ size = 20, color = colors.ink, weight = 'medium', align, style, ...rest }: JpTextProps) {
  return (
    <RNText
      {...rest}
      style={[
        { fontSize: size, lineHeight: Math.round(size * 1.3), color, fontWeight: WEIGHT[weight], fontFamily: jpFont },
        align ? { textAlign: align } : null,
        style,
      ]}
    />
  );
}