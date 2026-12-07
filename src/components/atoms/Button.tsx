import { colors, fonts, radius, size as SIZE } from '@/theme/index';
import { ActivityIndicator, Pressable, Text as RNText, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Icon, type IconName } from './Icon';

export type ButtonKind = 'primary' | 'secondary' | 'light' | 'dark' | 'danger' | 'dangerGhost' | 'gold' | 'ghost';

export type ButtonProps = {
  title: string;
  onPress?: () => void;
  kind?: ButtonKind;
  size?: 'md' | 'sm';
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
};

type Look = { bg: string; fg: string; edge: string; border?: string };

const LOOK: Record<ButtonKind, Look> = {
  primary: { bg: colors.red, fg: '#FFFFFF', edge: colors.redDark },
  secondary: { bg: '#FFFFFF', fg: colors.ink, edge: colors.line2, border: colors.line2 },
  light: { bg: '#FFFFFF', fg: colors.navy, edge: 'rgba(0,0,0,0.18)' },
  dark: { bg: colors.navy, fg: '#FFFFFF', edge: '#0E1120' },
  danger: { bg: colors.danger, fg: '#FFFFFF', edge: '#7F1A15' },
  dangerGhost: { bg: '#FFFFFF', fg: colors.danger, edge: '#F0C4C0', border: '#F0C4C0' },
  gold: { bg: colors.gold, fg: colors.navy, edge: '#C48C14' },
  ghost: { bg: 'transparent', fg: colors.blue, edge: 'transparent' },
};

export function Button({
  title,
  onPress,
  kind = 'primary',
  size = 'md',
  icon,
  disabled = false,
  loading = false,
  fullWidth = true,
  style,
  accessibilityHint,
}: ButtonProps) {
  const inactive = disabled || loading;
  const look = LOOK[kind];
  const link = kind === 'ghost';
  const edgeH = link ? 0 : size === 'sm' ? 3 : 4;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={[fullWidth && !link ? styles.full : styles.auto, { opacity: inactive ? 0.38 : 1 }, style]}>
      {({ pressed }) => (
        <View style={{ paddingTop: pressed ? edgeH - 1 : 0 }}>
          <View
            style={[
              styles.base,
              size === 'sm' ? styles.sm : styles.md,
              link && styles.link,
              {
                backgroundColor: look.bg,
                borderColor: look.border ?? 'transparent',
                borderWidth: look.border ? 1.5 : 0,
                // tepi bawah "3D"
                borderBottomWidth: link ? 0 : (look.border ? 1.5 : 0) + (pressed ? 1 : edgeH),
                borderBottomColor: link ? 'transparent' : look.edge,
              },
              kind === 'primary' && !pressed && styles.glow,
              link && pressed && { backgroundColor: '#EEF3FC' },
            ]}>
            {loading ? (
              <ActivityIndicator color={look.fg} />
            ) : (
              <View style={styles.row}>
                {icon ? <Icon name={icon} size={size === 'sm' ? 16 : 18} color={look.fg} /> : null}
                <RNText style={[styles.title, size === 'sm' && styles.titleSm, link && styles.linkTitle, { color: look.fg }]} numberOfLines={1}>
                  {title}
                </RNText>
              </View>
            )}
          </View>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.btn, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  md: { minHeight: SIZE.button, paddingVertical: 14 },
  sm: { minHeight: 40, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 12 },
  link: { minHeight: 0, paddingVertical: 6, paddingHorizontal: 6, borderRadius: 10 },
  glow: {
    shadowColor: colors.red,
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  full: { alignSelf: 'stretch' },
  auto: { alignSelf: 'flex-start' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontFamily: fonts.bold, fontSize: 16 },
  titleSm: { fontSize: 14 },
  linkTitle: { fontFamily: fonts.semibold, fontSize: 14 },
});