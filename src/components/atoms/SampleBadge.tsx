// ATOM (v8 · Paket C): label kecil "DATA CONTOH" di samping judul layar.
// Dipakai di tab Simulasi, Progres, dan Profil saat mode uji coba (EXPO_PUBLIC_USER_TEST=true):
// isi layar berasal dari src/data/sampleData.ts, bukan progres pengguna.

import { colors, fonts } from '@/theme/index';
import { StyleSheet, View } from 'react-native';
import { Icon } from './Icon';
import { Text } from './Text';

export type SampleBadgeProps = { label?: string };

export function SampleBadge({ label = 'DATA CONTOH' }: SampleBadgeProps) {
  return (
    <View style={styles.badge} accessibilityLabel="Data contoh, bukan data kamu">
      <Icon name="eye-outline" size={12} color={colors.ink2} />
      <Text variant="small" style={styles.text}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.line2,
    borderRadius: 99,
    paddingHorizontal: 9,
    paddingVertical: 3,
    backgroundColor: colors.surface,
  },
  text: { fontFamily: fonts.extrabold, fontSize: 10.5, letterSpacing: 0.6, color: colors.ink2 },
});