// ORGANISM (v7): pop up tawaran free trial Premium 7 hari, berbentuk bottom sheet.
// Muncul SEKALI di Beranda setelah pengguna berhasil membuat akun (entitlements.trialOffer = 'pending').
// "Mulai trial gratis" → premium aktif 7 hari di HP ini, tidak ditagih otomatis.
// "Nanti saja" / tombol X → trial masih bisa dimulai dari layar Premium.
// v7: versi DEMO juga menampilkan pop up untuk pengguna tanpa akun (offline), supaya bisa diuji.
//     Pemicunya: onboarding selesai di versi demo → offerTrial().

import { ENV } from '@/config/env';
import { SIM_DAILY_LIMIT_PREMIUM, TRIAL_DAYS } from '@/config/pricing';
import { addDays, formatDate } from '@/lib/date';
import { useApp } from '@/store/AppStore';
import { isPremium } from '@/store/selectors';
import { colors, fonts } from '@/theme/index';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Icon, Text, type IconName } from '../atoms';

export type TrialOfferModalProps = {
  visible: boolean;
  onAccept: () => void;
  onLater: () => void;
};

const PERKS: { icon: IconName; bg: string; fg: string; title: string; sub: string }[] = [
  {
    icon: 'document-text-outline',
    bg: colors.redSoft,
    fg: colors.red,
    title: `${SIM_DAILY_LIMIT_PREMIUM} simulasi penuh per hari`,
    sub: 'Tanpa tiket',
  },
  { icon: 'bulb-outline', bg: colors.kotobaSoft, fg: colors.kotobaText, title: 'Pembahasan tiap soal', sub: 'Tahu kenapa jawabanmu salah' },
  {
    icon: 'calendar-outline',
    bg: colors.greenSoft,
    fg: colors.green,
    title: 'Flashcard sesuai tanggal ujian',
    sub: 'Semua kartu sempat diulang',
  },
];

export function TrialOfferModal({ visible, onAccept, onLater }: TrialOfferModalProps) {
  const { state } = useApp();
  const insets = useSafeAreaInsets();
  const ent = state.entitlements;

  // versi demo: tampil juga untuk tamu (tanpa akun) selama tawaran masih 'pending'
  const demoGuest = ENV.demo && ent.trialOffer === 'pending' && !ent.trialUsed && !isPremium(state);
  // v8 · Paket C: versi uji coba tidak menawarkan trial (tidak ada akun/billing).
  const show = (visible || demoGuest) && !ENV.userTest;

  const name = state.profile.name?.trim();
  const endDate = formatDate(addDays(new Date(), TRIAL_DAYS));

  return (
    <Modal visible={show} transparent animationType="slide" onRequestClose={onLater} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onLater} accessibilityRole="button" accessibilityLabel="Tutup" />
        <View style={[styles.sheet, { paddingBottom: 22 + insets.bottom }]} accessibilityViewIsModal>
          <View style={styles.grab} />

          <View style={styles.top}>
            <View style={styles.badge}>
              <Icon name="star" size={13} color={colors.kotobaText} />
              <Text style={styles.badgeText}>{TRIAL_DAYS} HARI GRATIS</Text>
            </View>
            <Pressable onPress={onLater} style={styles.close} accessibilityRole="button" accessibilityLabel="Tutup" hitSlop={8}>
              <Icon name="close" size={17} color={colors.ink2} />
            </Pressable>
          </View>

          <Text variant="h1" style={{ marginTop: 12 }}>
            {name ? `Coba Premium dulu, ${name}` : 'Coba Premium dulu'}
          </Text>
          <Text tone="muted" style={{ marginTop: 4 }}>
            Akunmu sudah jadi. Ini bonus untuk minggu pertama.
          </Text>

          <View style={styles.perks}>
            {PERKS.map((p) => (
              <View key={p.title} style={styles.perk}>
                <View style={[styles.perkIcon, { backgroundColor: p.bg }]}>
                  <Icon name={p.icon} size={20} color={p.fg} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="bodyBold">{p.title}</Text>
                  <Text variant="small" tone="muted">
                    {p.sub}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          <View style={styles.note}>
            <Icon name="shield-checkmark-outline" size={17} color={colors.green} />
            <Text variant="small" tone="muted" style={{ flex: 1 }}>
              Tidak ditagih otomatis · berakhir {endDate}
            </Text>
          </View>

          <Button title="Mulai trial gratis" onPress={onAccept} style={{ marginTop: 14 }} />
          <Pressable onPress={onLater} accessibilityRole="button" style={styles.later} hitSlop={6}>
            <Text variant="bodyBold" tone="muted">
              Nanti saja
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(17,19,28,0.48)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.paper,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 10,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  grab: { width: 40, height: 5, borderRadius: 3, backgroundColor: colors.line2, alignSelf: 'center', marginBottom: 14 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.kotobaSoft,
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  badgeText: { fontFamily: fonts.extrabold, fontSize: 12, letterSpacing: 0.6, color: colors.kotobaText },
  close: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.muted, alignItems: 'center', justifyContent: 'center' },
  perks: { gap: 12, marginTop: 16 },
  perk: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  perkIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.muted,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 16,
  },
  later: { alignSelf: 'center', paddingVertical: 12 },
});