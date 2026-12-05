import { colors, radius } from '@/theme/index';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, JpText, Text, type IconName } from '../atoms';

export type ListRowStatus = 'open' | 'locked' | 'done' | 'current';

export type ListRowProps = {
  title: string;
  subtitle?: string;
  /** teks pendek di kotak kiri (huruf Jepang atau kode seperti "t1") */
  badge?: string;
  /** atau ikon di kotak kiri */
  icon?: IconName;
  badgeTone?: 'red' | 'green' | 'blue' | 'muted' | 'premium';
  status?: ListRowStatus;
  right?: ReactNode;      // menggantikan penanda kanan bawaan
  onPress?: () => void;
  children?: ReactNode;   // isi tambahan di bawah judul (misalnya ProgressBar)
};

const BADGE = {
  red: { bg: colors.redSoft, fg: colors.red },
  green: { bg: colors.greenSoft, fg: colors.green },
  blue: { bg: colors.bunpoSoft, fg: colors.bunpo },
  muted: { bg: colors.muted, fg: colors.ink2 },
  premium: { bg: colors.premium, fg: colors.gold },
} as const;

const isJapanese = (s: string) => /[\u3040-\u30ff\u4e00-\u9faf]/.test(s);

export function ListRow({
  title,
  subtitle,
  badge,
  icon,
  badgeTone,
  status = 'open',
  right,
  onPress,
  children,
}: ListRowProps) {
  const locked = status === 'locked';
  const tone = badgeTone ?? (status === 'done' ? 'green' : locked ? 'muted' : 'red');
  const b = BADGE[tone];
  const pressable = !!onPress && !locked;

  const marker =
    right ??
    (status === 'done' ? (
      <Icon name="checkmark-circle" size={20} color={colors.green} />
    ) : locked ? (
      <Icon name="lock-closed" size={18} color={colors.ink2} />
    ) : pressable ? (
      <Icon name="chevron-forward" size={18} color={colors.ink2} />
    ) : null);

  return (
    <Pressable
      onPress={onPress}
      disabled={!pressable}
      accessibilityRole={pressable ? 'button' : undefined}
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      accessibilityState={{ disabled: locked }}
      style={({ pressed }) => [
        styles.row,
        status === 'current' && styles.current,
        locked && styles.locked,
        pressed && pressable && styles.pressed,
      ]}>
      {badge || icon ? (
        <View style={[styles.badge, { backgroundColor: b.bg }]}>
          {icon ? (
            <Icon name={icon} size={18} color={b.fg} />
          ) : isJapanese(badge!) ? (
            <JpText size={18} color={b.fg} weight="bold">{badge}</JpText>
          ) : (
            <Text variant="h3" color={b.fg}>{badge}</Text>
          )}
        </View>
      ) : null}
      <View style={styles.body}>
        <Text variant="h3" numberOfLines={1}>{title}</Text>
        {subtitle ? <Text variant="small" tone="muted" numberOfLines={2}>{subtitle}</Text> : null}
        {children}
      </View>
      {marker}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md + 1,
    padding: 11,
    minHeight: 60,
  },
  current: { borderColor: colors.red, borderWidth: 1.5 },
  locked: { opacity: 0.55 },
  pressed: { opacity: 0.8 },
  badge: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: 3 },
});