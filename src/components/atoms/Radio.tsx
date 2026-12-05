import { colors } from '@/theme/index';
import { View } from 'react-native';

export type RadioState = 'off' | 'on' | 'right' | 'wrong';

export function Radio({ state = 'off', size = 18 }: { state?: RadioState; size?: number }) {
  const color =
    state === 'right' ? colors.green : state === 'wrong' ? colors.red : state === 'on' ? colors.red : '#BDB4A3';
  const filled = state !== 'off';
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: filled ? Math.round(size * 0.28) : 1.5,
        borderColor: color,
        backgroundColor: '#FFFFFF',
      }}
    />
  );
}