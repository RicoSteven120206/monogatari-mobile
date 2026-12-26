// ORGANISM (v6): layar "Buka pertemuan baru" dengan energi.
//   - masih ada energi → tombol "Buka dengan 1 ⚡" (energi baru terpakai setelah ditekan)
//   - energi habis     → ajakan Premium (tanpa batas) + info terisi lagi besok
// Dipakai layar materi lokal (app/materi/[id].tsx) dan pertemuan mode server (app/sesi/[id].tsx).

import { colors, fonts, radius } from '@/theme/index';
import { StyleSheet, View } from 'react-native';
import { Button, Text } from '../atoms';
import { EnergyPill } from '../molecules/EnergyPill';

export type EnergyGateProps = {
  title: string;
  subtitle?: string;
  /** sisa energi (Infinity = premium) */
  left: number;
  max: number;
  onOpen: () => void;
  onPremium: () => void;
  onBack: () => void;
  /** versi demo: isi ulang energi tanpa menunggu besok */
  onDemoRefill?: () => void;
};

export function EnergyGate({ title, subtitle, left, max, onOpen, onPremium, onBack, onDemoRefill }: EnergyGateProps) {
  const empty = Number.isFinite(left) && left <= 0;
  return (
    <View style={{ gap: 14 }}>
      <View style={styles.card}>
        <Text style={styles.big}>⚡</Text>
        <Text variant="h2" align="center">{title}</Text>
        {subtitle ? <Text tone="muted" align="center">{subtitle}</Text> : null}
        <EnergyPill left={left} max={max} />
        <Text variant="small" tone="muted" align="center">
          {empty
            ? `Energi hari ini sudah dipakai untuk ${max} pertemuan. Energi terisi penuh lagi besok pagi.`
            : 'Membuka pertemuan baru memakai 1 energi. Pertemuan yang sudah dibuka bisa diulang kapan saja tanpa energi.'}
        </Text>
      </View>

      {empty ? (
        <>
          <Button title="Buka tanpa batas dengan Premium" kind="gold" onPress={onPremium} />
          {onDemoRefill ? <Button title="Isi ulang energi (alat demo)" kind="secondary" onPress={onDemoRefill} /> : null}
          <Button title="Kembali ke Beranda" kind="ghost" onPress={onBack} />
        </>
      ) : (
        <>
          <Button title="Buka pertemuan · pakai 1 ⚡" onPress={onOpen} />
          <Button title="Nanti saja" kind="ghost" onPress={onBack} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg + 4,
    padding: 20,
    gap: 10,
    alignItems: 'center',
  },
  big: { fontSize: 44, lineHeight: 54, fontFamily: fonts.extrabold },
});