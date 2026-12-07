import { colors, fonts } from '@/theme/index';
import Svg, { Circle, Text as SvgText } from 'react-native-svg';

export type ProgressRingProps = {
  value: number;
  max: number;
  unit?: string;   // tulisan kecil di bawah angka ('' = tidak ada)
  size?: number;
  variant?: 'light' | 'dark';
};

export function ProgressRing({ value, max, unit = 'menit', size = 84, variant = 'light' }: ProgressRingProps) {
  const dark = variant === 'dark';
  const stroke = dark ? 6 : 10;
  const r = 42 - stroke / 2 - 1;
  const circ = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const done = pct >= 1;
  const shown = Math.min(Math.round(value), 999);
  const fg = dark ? colors.gold : done ? colors.green : colors.red;

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 84 84"
      accessibilityRole="progressbar"
      accessibilityLabel={`${shown} dari ${max} ${unit}`}>
      <Circle cx={42} cy={42} r={r} stroke={dark ? 'rgba(255,255,255,0.14)' : colors.line} strokeWidth={stroke} fill="none" />
      {pct > 0 ? (
        <Circle
          cx={42}
          cy={42}
          r={r}
          stroke={fg}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circ}`}
          strokeDashoffset={circ * (1 - pct)}
          transform="rotate(-90 42 42)"
        />
      ) : null}
      <SvgText
        x={42}
        y={unit ? 44 : 49}
        textAnchor="middle"
        fontSize={dark ? 20 : 16}
        fontWeight="800"
        fontFamily={fonts.extrabold}
        fill={dark ? '#FFFFFF' : colors.ink}>
        {`${shown}/${max}`}
      </SvgText>
      {unit ? (
        <SvgText x={42} y={58} textAnchor="middle" fontSize={9} fontFamily={fonts.regular} fill={dark ? 'rgba(255,255,255,0.7)' : colors.ink2}>
          {unit}
        </SvgText>
      ) : null}
    </Svg>
  );
}