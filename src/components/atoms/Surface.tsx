import { colors, radius, shadow } from '@/theme/index';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

export type SurfaceTone = 'default' | 'highlight' | 'success' | 'info' | 'warning' | 'premium' | 'paper' | 'promo' | 'danger' | 'dashed';

export type SurfaceProps = {
  children: ReactNode;
  tone?: SurfaceTone;
  padding?: number;
  gap?: number;
  row?: boolean; // susun isi menyamping
  style?: StyleProp<ViewStyle>;
};

const TONES: Record<SurfaceTone, ViewStyle> = {
  default: { backgroundColor: colors.surface, borderColor: colors.line, ...shadow.sh1 },
  highlight: { backgroundColor: colors.surface, borderColor: colors.red, borderWidth: 1.5, ...shadow.sh1 },
  success: { backgroundColor: colors.greenSoft, borderColor: colors.greenLine },
  info: { backgroundColor: colors.blueSoft2, borderColor: colors.blueSoft2, borderRadius: radius.md },
  warning: { backgroundColor: colors.warningSoft, borderColor: colors.warningLine, borderRadius: radius.md },
  premium: { backgroundColor: colors.navy, borderColor: colors.navy, ...shadow.today },
  paper: { backgroundColor: colors.paper, borderColor: colors.line },
  promo: { backgroundColor: colors.promo, borderColor: colors.promo, ...shadow.sh1 },
  danger: { backgroundColor: colors.dangerSoft, borderColor: '#F3C0BA', borderRadius: radius.md },
  dashed: { backgroundColor: '#FFFDFA', borderColor: colors.line2, borderStyle: 'dashed', borderWidth: 1.5 },
};

export function Surface({ children, tone = 'default', padding = 15, gap = 6, row, style }: SurfaceProps) {
  return (
    <View style={[styles.base, TONES[tone], { padding, gap }, row && styles.row, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.lg, borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
});