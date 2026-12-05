import { colors, radius, space } from '@/theme/index';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

export type SurfaceTone = 'default' | 'highlight' | 'success' | 'info' | 'warning' | 'premium' | 'paper';

const TONES: Record<SurfaceTone, ViewStyle> = {
  default: { backgroundColor: colors.surface, borderColor: colors.line },
  highlight: { backgroundColor: colors.surface, borderColor: colors.red, borderWidth: 1.5 },
  success: { backgroundColor: colors.greenSoft, borderColor: '#BFE3CD' },
  info: { backgroundColor: colors.bunpoSoft, borderColor: '#C5D8F7' },
  warning: { backgroundColor: colors.warningSoft, borderColor: '#ECD48A' },
  premium: { backgroundColor: colors.premium, borderColor: colors.premium },
  paper: { backgroundColor: colors.paper, borderColor: colors.line },
};

export type SurfaceProps = {
  children: ReactNode;
  tone?: SurfaceTone;
  padding?: number;
  gap?: number;
  row?: boolean; // susun isi menyamping
  style?: StyleProp<ViewStyle>;
};

export function Surface({ children, tone = 'default', padding = space.lg - 2, gap = space.sm - 2, row, style }: SurfaceProps) {
  return (
    <View
      style={[
        styles.base,
        TONES[tone],
        { padding, gap },
        row ? styles.row : null,
        style,
      ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.lg, borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
});