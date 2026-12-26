// MOLECULE (v6): chip energi di Beranda — "⚡ 2/2 energi" atau "⚡ Tanpa batas · Premium".
// Gratis: 2 energi per hari (1 pertemuan baru = 1 energi), terisi lagi besok.
// v6.1: energi di-hold (ENERGY_ENABLED = false) → chip tidak ditampilkan sama sekali.

import { ENERGY_ENABLED } from '@/config/pricing';
import { colors, fonts } from '@/theme/index';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../atoms';

export type EnergyPillProps = {
  /** sisa energi; Infinity = premium */
  left: number;
  max: number;
  onPress?: () => void;
};

export function EnergyPill({ left, max, onPress }: EnergyPillProps) {
  if (!ENERGY_ENABLED) return null;
  const unlimited = !Number.isFinite(left);
  const empty = !unlimited && left <= 0;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={unlimited ? 'Energi tanpa batas, Premium' : `Energi ${left} dari ${max}`}
      style={({ pressed }) => [styles.pill, empty && styles.empty, unlimited && styles.premium, pressed && { opacity: 0.85 }]}>
      <Text style={styles.bolt}>⚡</Text>
      {unlimited ? (
        <Text variant="small" style={[styles.text, { color: colors.navy }]}>Energi tanpa batas · Premium</Text>
      ) : (
        <View style={styles.row}>
          {Array.from({ length: max }, (_, i) => (
            <View key={i} style={[styles.dot, i < left ? styles.dotOn : null]} />
          ))}
          <Text variant="small" style={[styles.text, empty && { color: colors.red }]}>
            {empty ? 'Energi habis · terisi lagi besok' : `${left}/${max} energi · 1 pertemuan = 1 energi`}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFF6DF',
    borderWidth: 1,
    borderColor: '#F8E7B8',
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  empty: { backgroundColor: colors.redSoft, borderColor: '#F6C9C3' },
  premium: { backgroundColor: '#FFF1C9', borderColor: colors.gold },
  bolt: { fontSize: 14, lineHeight: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#E8DDBE' },
  dotOn: { backgroundColor: colors.gold },
  text: { fontFamily: fonts.bold, color: colors.ink, marginLeft: 4 },
});