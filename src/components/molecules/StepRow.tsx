import { colors, radius, shadow } from '@/theme/index';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../atoms';

export type StepRowProps = {
  index: number;
  title: string;
  subtitle?: string;
  done?: boolean;
  locked?: boolean;
  now?: boolean;
  onPress?: () => void;
};

export function StepRow({ index, title, subtitle, done = false, locked = false, now = false, onPress }: StepRowProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}${subtitle ? `, ${subtitle}` : ''}${done ? ', selesai' : locked ? ', terkunci' : ''}`}
      style={({ pressed }) => [
        styles.row,
        now && !locked && styles.now,
        locked && styles.locked,
        pressed && styles.pressed,
      ]}>
      <View style={[styles.chk, done && styles.chkDone]}>
        <Text variant="bodyBold" style={styles.chkText} color={done ? '#FFFFFF' : colors.ink2}>
          {done ? '✓' : locked ? '🔒' : String(index)}
        </Text>
      </View>
      <View style={styles.body}>
        <Text variant="bodyBold" style={styles.title}>{title}</Text>
        {subtitle ? <Text variant="small" tone="muted">{subtitle}</Text> : null}
      </View>
      <Text variant="h3" tone="faint">›</Text>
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
  now: { borderColor: colors.red, borderWidth: 1.5 },
  locked: { opacity: 0.5 },
  pressed: { transform: [{ scale: 0.985 }] },
  chk: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: colors.line2,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chkDone: { backgroundColor: colors.green, borderColor: colors.green },
  chkText: { fontSize: 13, lineHeight: 16 },
  body: { flex: 1, gap: 2 },
  title: { fontSize: 16 },
});