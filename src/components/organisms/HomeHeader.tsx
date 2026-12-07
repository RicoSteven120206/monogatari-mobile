import { colors, fonts, shadow } from '@/theme/index';
import { Pressable, Text as RNText, StyleSheet, View } from 'react-native';
import { Text } from '../atoms';

export type HomeHeaderProps = {
  dateLabel: string;     // "Senin, 7 Desember"
  greeting: string;      // "Selamat malam"
  streak: number;
  onSettings: () => void;
};

export function HomeHeader({ dateLabel, greeting, streak, onSettings }: HomeHeaderProps) {
  const hot = streak > 0;
  return (
    <View style={styles.row}>
      <View style={styles.left}>
        <Text variant="small" tone="muted">{dateLabel}</Text>
        <Text variant="h1" accessibilityRole="header">{greeting} 👋</Text>
      </View>
      <View style={styles.right}>
        <View style={[styles.pill, hot && styles.hot]} accessibilityLabel={`Streak ${streak} hari`}>
          <RNText style={[styles.pillText, hot && { color: colors.hotText }]}>🔥 {streak}</RNText>
        </View>
        <Pressable
          onPress={onSettings}
          accessibilityRole="button"
          accessibilityLabel="Pengaturan"
          style={({ pressed }) => [styles.icon, pressed && { transform: [{ scale: 0.95 }] }]}>
          <RNText style={styles.gear}>⚙</RNText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  left: { flex: 1 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 2 },
  pill: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 999,
    paddingHorizontal: 12,
    height: 36,
    justifyContent: 'center',
    ...shadow.sh1,
  },
  hot: { backgroundColor: colors.hotBg, borderColor: colors.hotLine },
  pillText: { fontFamily: fonts.extrabold, fontSize: 13, color: colors.ink },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.sh1,
  },
  gear: { fontSize: 18, color: colors.ink },
});