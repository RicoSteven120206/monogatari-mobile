import { colors, radius, shadow } from '@/theme/index';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, JpText, Text, type IconName } from '../atoms';

export type ListRowStatus = 'open' | 'locked' | 'done' | 'current';

export type ListRowProps = {
  title: string;
  subtitle?: string;
  /** teks pendek di kotak kiri (huruf Jepang, "✓", "…") */
  badge?: string;
  /** atau ikon di kotak kiri */
  icon?: IconName;
  badgeTone?: 'red' | 'green' | 'blue' | 'muted' | 'premium';
  status?: ListRowStatus;
  right?: ReactNode;      // menggantikan penanda kanan bawaan
  onPress?: () => void;
  children?: ReactNode;   // isi tambahan di bawah judul
};

const BADGE = {
  red: { bg: colors.red, fg: '#FFFFFF' },
  green: { bg: colors.greenSoft, fg: colors.green },
  blue: { bg: colors.blueSoft, fg: colors.blue },
  muted: { bg: colors.mutedIcon, fg: colors.ink2 },
  premium: { bg: colors.navy, fg: colors.gold },
} as const;

const isJapanese = (s: string) => /[぀-ヿ一-龯]/.test(s);

export function ListRow({ title, subtitle, badge, icon, badgeTone, status = 'open', right, onPress, children }: ListRowProps) {
  const locked = status === 'locked';
  const tone = badgeTone ?? (status === 'done' ? 'green' : status === 'current' ? 'red' : 'muted');
  const b = BADGE[tone];
  // baris terkunci tetap bisa diketuk agar layar bisa menampilkan alasannya (toast)
  const pressable = !!onPress;
  const shownBadge = status === 'done' && !badge && !icon ? '✓' : badge;

  const marker =
    right ??
    (pressable && status !== 'done' && !locked ? <Text variant="h3" tone="faint">›</Text> : null);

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
      {shownBadge || icon ? (
        <View style={[styles.badge, { backgroundColor: b.bg }]}>
          {icon ? (
            <Icon name={icon} size={20} color={b.fg} />
          ) : isJapanese(shownBadge!) ? (
            <JpText size={18} color={b.fg} weight="bold">{shownBadge}</JpText>
          ) : (
            <Text variant="h3" color={b.fg}>{shownBadge}</Text>
          )}
        </View>
      ) : null}
      <View style={styles.body}>
        <Text variant="bodyBold" style={styles.title} numberOfLines={1}>{title}</Text>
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
    gap: 13,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    paddingVertical: 13,
    paddingHorizontal: 14,
    minHeight: 64,
    ...shadow.sh1,
  },
  current: { borderColor: colors.red, borderWidth: 1.5 },
  locked: { opacity: 0.5 },
  pressed: { transform: [{ scale: 0.985 }] },
  badge: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: 2 },
  title: { fontSize: 16 },
});