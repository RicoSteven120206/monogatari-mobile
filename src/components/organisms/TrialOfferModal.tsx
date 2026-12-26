// ORGANISM (v6): pop up tawaran free trial Premium 7 hari.
// Muncul SEKALI di Beranda setelah pengguna berhasil membuat akun (entitlements.trialOffer = 'pending').
// "Mulai trial" → premium aktif 7 hari di HP ini. "Nanti saja" → trial masih bisa dimulai dari layar Premium.
// v6.1: keuntungan disesuaikan — simulasi lengkap tanpa tiket; baris energi hanya jika energi aktif.

import { ENERGY_ENABLED, TRIAL_DAYS } from '@/config/pricing';
import { colors, fonts, radius } from '@/theme/index';
import { Modal, StyleSheet, View } from 'react-native';
import { Button, Text } from '../atoms';

export type TrialOfferModalProps = {
  visible: boolean;
  onAccept: () => void;
  onLater: () => void;
};

const PERKS = [
  ...(ENERGY_ENABLED ? ['⚡ Energi tanpa batas: buka pertemuan sebanyak yang kamu mau'] : []),
  '🎯 Simulasi lengkap JFT-Basic tanpa batas, tanpa tiket',
  '📝 Pembahasan tiap soal & analisis bagian lemah',
  '📅 Rencana ulang kartu sampai hari ujian',
];

export function TrialOfferModal({ visible, onAccept, onLater }: TrialOfferModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onLater}>
      <View style={styles.backdrop}>
        <View style={styles.card} accessibilityViewIsModal>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>GRATIS {TRIAL_DAYS} HARI</Text>
          </View>
          <Text variant="h1" align="center">Akunmu sudah jadi! 🎉</Text>
          <Text tone="muted" align="center">Coba semua fitur Premium gratis selama {TRIAL_DAYS} hari. Tanpa kartu, tanpa biaya.</Text>
          <View style={{ gap: 8, alignSelf: 'stretch' }}>
            {PERKS.map((p) => (
              <Text key={p} variant="small" style={styles.perk}>{p}</Text>
            ))}
          </View>
          <Button title={`Mulai trial ${TRIAL_DAYS} hari gratis`} kind="gold" onPress={onAccept} style={{ alignSelf: 'stretch' }} />
          <Button title="Nanti saja" kind="ghost" onPress={onLater} />
          <Text variant="small" tone="faint" align="center">Setelah {TRIAL_DAYS} hari, akun kembali ke paket gratis secara otomatis.</Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(20,22,36,0.55)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: colors.paper,
    borderRadius: radius.lg + 6,
    padding: 22,
    gap: 12,
    alignItems: 'center',
  },
  badge: { backgroundColor: colors.gold, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 5 },
  badgeText: { fontFamily: fonts.extrabold, fontSize: 12, letterSpacing: 0.6, color: colors.navy },
  perk: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 },
});