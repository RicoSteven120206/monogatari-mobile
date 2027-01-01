// ORGANISM (PWA, khusus web): bottom sheet "Pasang Monogatari di layar utama".
//   - Chrome / Edge / Samsung Internet (Android & komputer): tombol "Pasang sekarang" → dialog pasang bawaan browser.
//   - iPhone / iPad (Safari): langkah manual Bagikan → Tambah ke Layar Utama (Apple tidak menyediakan dialog pasang).
//   - Browser lain (mis. Firefox komputer): saran membuka di Chrome/Edge.
// Juga mengekspor <InstallAppCard> untuk tab Profil.

import { useToast } from '@/hooks/useToast';
import { applyUpdate, checkForUpdate, promptInstall, usePwa } from '@/services/pwa';
import { colors, fonts, radius } from '@/theme/index';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Icon, Text, type IconName } from '../atoms';

export type InstallAppSheetProps = {
  visible: boolean;
  onClose: () => void;
};

const BENEFITS: { icon: IconName; text: string }[] = [
  { icon: 'flash-outline', text: 'Terbuka cepat dari ikon, tanpa mengetik alamat' },
  { icon: 'cloud-offline-outline', text: 'Tetap bisa belajar saat sinyal hilang' },
  { icon: 'phone-portrait-outline', text: 'Layar penuh seperti aplikasi, tanpa bar browser' },
];

function IosSteps() {
  const steps: { icon: IconName; title: string; sub: string }[] = [
    { icon: 'share-outline', title: 'Ketuk tombol Bagikan', sub: 'Ikon kotak dengan panah ke atas, di bar bawah/atas Safari' },
    { icon: 'add-circle-outline', title: 'Pilih "Tambah ke Layar Utama"', sub: 'Geser daftar ke bawah jika belum terlihat' },
    { icon: 'checkmark-circle-outline', title: 'Ketuk "Tambah"', sub: 'Ikon Monogatari muncul di layar utama' },
  ];
  return (
    <View style={styles.steps}>
      {steps.map((s, i) => (
        <View key={s.title} style={styles.step}>
          <View style={styles.stepNum}>
            <Text style={styles.stepNumText}>{i + 1}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="bodyBold">{s.title}</Text>
            <Text variant="small" tone="muted">{s.sub}</Text>
          </View>
          <Icon name={s.icon} size={22} color={colors.blue} />
        </View>
      ))}
    </View>
  );
}

export function InstallAppSheet({ visible, onClose }: InstallAppSheetProps) {
  const pwa = usePwa();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const install = async () => {
    setBusy(true);
    const result = await promptInstall();
    setBusy(false);
    if (result === 'accepted') {
      toast('Monogatari dipasang. Buka dari ikon di layar utama.');
      onClose();
    } else if (result === 'unavailable') {
      toast('Browser belum siap memasang. Coba lagi sebentar lagi.');
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel="Tutup" />
        <View style={[styles.sheet, { paddingBottom: 22 + insets.bottom }]} accessibilityViewIsModal>
          <View style={styles.grab} />
          <View style={styles.head}>
            <View style={styles.appIcon}>
              <Text style={styles.appIconText}>物語</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="h3">Pasang Monogatari</Text>
              <Text variant="small" tone="muted">Gratis · ukuran ± 3 MB · tanpa Play Store</Text>
            </View>
            <Pressable onPress={onClose} style={styles.close} accessibilityRole="button" accessibilityLabel="Tutup" hitSlop={8}>
              <Icon name="close" size={17} color={colors.ink2} />
            </Pressable>
          </View>

          {pwa.standalone ? (
            <View style={styles.okBox}>
              <Icon name="checkmark-circle" size={20} color={colors.green} />
              <Text variant="bodyBold" style={{ flex: 1, color: colors.green }}>Sudah terpasang dan sedang dipakai sebagai aplikasi.</Text>
            </View>
          ) : pwa.ios ? (
            <IosSteps />
          ) : (
            <View style={styles.benefits}>
              {BENEFITS.map((b) => (
                <View key={b.text} style={styles.benefit}>
                  <Icon name={b.icon} size={19} color={colors.red} />
                  <Text variant="body" style={{ flex: 1 }}>{b.text}</Text>
                </View>
              ))}
            </View>
          )}

          <View style={{ marginTop: 18, gap: 8 }}>
            {pwa.standalone ? (
              <Button title="Tutup" kind="secondary" onPress={onClose} />
            ) : pwa.ios ? (
              <Button title="Mengerti" onPress={onClose} />
            ) : pwa.installable ? (
              <>
                <Button title="Pasang sekarang" icon="download-outline" loading={busy} onPress={() => void install()} />
                <Button title="Nanti saja" kind="ghost" onPress={onClose} />
              </>
            ) : (
              <>
                <View style={styles.note}>
                  <Icon name="information-circle-outline" size={18} color={colors.ink2} />
                  <Text variant="small" tone="muted" style={{ flex: 1 }}>
                    Browser ini belum menawarkan pemasangan. Buka monogatari di Chrome atau Edge, lalu pilih menu ⋮ → "Instal aplikasi" / "Tambahkan ke layar utama".
                  </Text>
                </View>
                <Button title="Mengerti" kind="secondary" onPress={onClose} />
              </>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** Kartu di tab Profil: status pemasangan + versi aplikasi web. Hanya tampil di web. */
export function InstallAppCard() {
  const pwa = usePwa();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [checking, setChecking] = useState(false);

  if (!pwa.web) return null;

  const check = async () => {
    setChecking(true);
    const ready = await checkForUpdate();
    setChecking(false);
    toast(ready ? 'Versi baru siap. Ketuk "Muat ulang".' : pwa.online ? 'Kamu sudah memakai versi terbaru.' : 'Sedang offline. Coba lagi saat online.');
  };

  const status = pwa.standalone
    ? { title: 'Terpasang sebagai aplikasi', sub: 'Dibuka dari ikon layar utama', icon: 'checkmark-circle' as IconName, tone: colors.green }
    : { title: 'Pasang di layar utama', sub: pwa.ios ? 'Lewat tombol Bagikan di Safari' : 'Lebih cepat & bisa dipakai offline', icon: 'download-outline' as IconName, tone: colors.red };

  return (
    <View style={styles.card}>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        style={({ pressed }) => [styles.cardRow, pressed && { opacity: 0.7 }]}>
        <View style={[styles.cardIcon, { backgroundColor: pwa.standalone ? colors.greenSoft : colors.redSoft }]}>
          <Icon name={status.icon} size={20} color={status.tone} />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="bodyBold">{status.title}</Text>
          <Text variant="small" tone="muted">{status.sub}</Text>
        </View>
        {!pwa.standalone ? (
          <View style={styles.pill}>
            <Text style={styles.pillText}>Pasang</Text>
          </View>
        ) : null}
      </Pressable>

      <View style={styles.cardFoot}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
          <View style={[styles.dot, { backgroundColor: pwa.offlineReady ? colors.green : colors.ink3 }]} />
          <Text variant="small" tone="muted">{pwa.offlineReady ? 'Siap dipakai offline' : 'Mode offline belum siap'}</Text>
        </View>
        {pwa.updateReady ? (
          <Pressable onPress={() => void applyUpdate()} accessibilityRole="button" hitSlop={8}>
            <Text style={styles.link}>Muat ulang versi baru</Text>
          </Pressable>
        ) : (
          <Pressable onPress={() => void check()} disabled={checking} accessibilityRole="button" hitSlop={8}>
            <Text style={styles.link}>{checking ? 'Memeriksa…' : 'Periksa pembaruan'}</Text>
          </Pressable>
        )}
      </View>

      <InstallAppSheet visible={open} onClose={() => setOpen(false)} />
    </View>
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
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  appIcon: { width: 52, height: 52, borderRadius: 14, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' },
  appIconText: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  close: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.muted, alignItems: 'center', justifyContent: 'center' },
  benefits: { gap: 12, marginTop: 18 },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  steps: { gap: 10, marginTop: 18 },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    padding: 12,
  },
  stepNum: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  stepNumText: { fontFamily: fonts.extrabold, fontSize: 13, color: colors.blue },
  okBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.greenSoft, borderRadius: 14, padding: 12, marginTop: 18 },
  note: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: colors.muted, borderRadius: 14, padding: 12 },

  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, paddingHorizontal: 14 },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13 },
  cardIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  pill: { backgroundColor: colors.red, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6 },
  pillText: { fontFamily: fonts.bold, fontSize: 12.5, color: '#FFFFFF' },
  cardFoot: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: colors.line, paddingVertical: 10, gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  link: { fontFamily: fonts.bold, fontSize: 13, color: colors.red },
});