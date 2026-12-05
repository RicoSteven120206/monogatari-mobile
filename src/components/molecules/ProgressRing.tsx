import { colors, fonts } from '@/theme/index';
import Svg, { Circle, Text as SvgText } from 'react-native-svg';

export type ProgressRingProps = {
  value: number;
  max: number;
  unit?: string;   // tulisan kecil di bawah angka
  size?: number;
};

export function ProgressRing({ value, max, unit = 'menit', size = 84 }: ProgressRingProps) {
  const r = 34;
  const circ = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const done = pct >= 1;
  const shown = Math.min(Math.round(value), 999);

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 84 84"
      accessibilityRole="progressbar"
      accessibilityLabel={`${shown} dari ${max} ${unit}`}>
      <Circle cx={42} cy={42} r={r} stroke={colors.muted} strokeWidth={10} fill="none" />
      <Circle
        cx={42}
        cy={42}
        r={r}
        stroke={done ? colors.green : colors.red}
        strokeWidth={10}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={`${circ}`}
        strokeDashoffset={circ * (1 - pct)}
        transform="rotate(-90 42 42)"
      />
      <SvgText x={42} y={44} textAnchor="middle" fontSize={16} fontWeight="800" fontFamily={fonts.extrabold} fill={colors.ink}>
        {`${shown}/${max}`}
      </SvgText>
      <SvgText x={42} y={58} textAnchor="middle" fontSize={9} fontFamily={fonts.regular} fill={colors.ink2}>
        {unit}
      </SvgText>
    </Svg>
  );
}