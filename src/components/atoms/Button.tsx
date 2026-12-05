import { colors, fonts, radius, size as SIZE } from '@/theme/index';
import { ActivityIndicator, Pressable, Text as RNText, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Icon, type IconName } from './Icon';

export type ButtonKind = 'primary' | 'secondary' | 'dark' | 'gold' | 'ghost';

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

const BG: Record<ButtonKind, string> = {
  primary: colors.red,
  secondary: colors.surface,
  dark: colors.ink,
  gold: colors.gold,
  ghost: 'transparent',
};

const FG: Record<ButtonKind, string> = {
  primary: '#FFFFFF',
  secondary: colors.ink,
  dark: '#FFFFFF',
  gold: colors.premium,
  ghost: colors.ink,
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
  const fg = inactive && kind !== 'ghost' && kind !== 'secondary' ? '#FFFFFF' : FG[kind];
  const bg = inactive && kind !== 'ghost' && kind !== 'secondary' ? colors.disabled : BG[kind];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        size === 'sm' ? styles.sm : styles.md,
        { backgroundColor: bg, opacity: pressed ? 0.85 : inactive && kind === 'secondary' ? 0.5 : 1 },
        kind === 'secondary' && styles.outline,
        fullWidth ? styles.full : styles.auto,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.row}>
          {icon ? <Icon name={icon} size={size === 'sm' ? 16 : 18} color={fg} /> : null}
          <RNText style={[styles.title, size === 'sm' && styles.titleSm, { color: fg }]} numberOfLines={1}>
            {title}
          </RNText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  md: { minHeight: SIZE.button, paddingVertical: 12 },
  sm: { minHeight: 36, paddingVertical: 6, paddingHorizontal: 14 },
  outline: { borderWidth: 1.5, borderColor: colors.ink },
  full: { alignSelf: 'stretch' },
  auto: { alignSelf: 'flex-start' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontFamily: fonts.bold, fontSize: 15 },
  titleSm: { fontSize: 13 },
});