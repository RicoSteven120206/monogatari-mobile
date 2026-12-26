// LAYAR PREMIUM — v6.
// - Harga paket dari src/config/pricing.ts (ganti angka di sana saja).
// - Free trial 7 hari: sekali per pengguna (juga ditawarkan lewat pop up setelah membuat akun).
// - Pembelian: PURCHASE_MODE 'simulasi' → konfirmasi lalu premium aktif di HP ini tanpa uang
//   sungguhan (backend belum punya endpoint pembayaran). Status ditandai jelas "SIMULASI".
// - Versi DEMO: tetap ada tombol mode uji untuk menyalakan/mematikan premium.

import { Button, Surface, Text } from '@/components/atoms';
import { TopBar } from '@/components/molecules';
import { ScreenTemplate } from '@/components/templates';
import { ENV } from '@/config/env';
import { PREMIUM_PLANS, rupiah, TICKET_PRICE, TRIAL_DAYS, type PlanCode } from '@/config/pricing';
import { useToast } from '@/hooks/useToast';
import { formatTanggal } from '@/lib/date';
import { confirmPurchase, purchaseIsSimulated } from '@/services/purchase';
import { useApp } from '@/store/AppStore';
import { canStartTrial, isPremium, onTrial, premiumUntil } from '@/store/selectors';
import { colors, fonts } from '@/theme/index';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

const BENEFITS = [
  '⚡ Energi tanpa batas: buka pertemuan baru kapan saja',
  '🎯 Semua jenis Simulasi Tes tanpa tiket (lengkap, mendengarkan, kosakata, menyusun kata)',
  '📝 Pembahasan tiap soal & analisis bagian lemah',
  '🧠 Soal salah jadi flashcard',
  '📅 Rencana belajar sampai hari ujian',
];

export default function PremiumScreen() {
  const { state, updateProfile, startTrial, activatePremium } = useApp();
  const toast = useToast();
  const [plan, setPlan] = useState<PlanCode>(PREMIUM_PLANS[0].code);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const premium = isPremium(state);
  const until = premiumUntil(state);
  const trialing = onTrial(state);
  const trialAvailable = canStartTrial(state);
  const signedIn = state.auth.status === 'signed_in';
  const selected = PREMIUM_PLANS.find((p) => p.code === plan) ?? PREMIUM_PLANS[0];
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const buy = async () => {
    setBusy(true);
    setMessage(null);
    const res = await confirmPurchase(`Premium ${selected.title}`, selected.price);
    setBusy(false);
    if (!res.ok) {
      if (res.message) setMessage(res.message);
      return;
    }
    activatePremium(selected.code);
    toast(`Premium ${selected.title} aktif ✨`);
    close();
  };

  const trial = () => {
    startTrial();
    toast(`Trial Premium ${TRIAL_DAYS} hari aktif ✨`);
    close();
  };

  return (
    <ScreenTemplate background={colors.premium} header={<TopBar title="Premium" onBack={close} backIcon="close" inverse />}>
      <Text variant="h1" tone="inverse">Siap di hari ujian, bukan cuma hafal</Text>

      {premium ? (
        <Surface style={styles.active}>
          <Text variant="h3">{trialing ? `✨ Trial Premium aktif` : '✨ Premium aktif'}</Text>
          <Text variant="small" tone="muted">
            {until ? `Berlaku sampai ${formatTanggal(until.slice(0, 10))}.` : 'Berlaku tanpa batas waktu.'}
            {trialing ? ' Setelah trial selesai, akun kembali ke paket gratis.' : ''}
          </Text>
        </Surface>
      ) : null}

      <View style={{ gap: 6 }}>
        {BENEFITS.map((b) => (
          <Text key={b} color={colors.premiumText}>{b}</Text>
        ))}
      </View>

      {trialAvailable ? (
        <Pressable
          onPress={signedIn ? trial : () => router.push({ pathname: '/masuk', params: { mode: 'daftar' } })}
          style={({ pressed }) => [styles.trial, pressed && { opacity: 0.9 }]}
          accessibilityRole="button">
          <View style={{ flex: 1 }}>
            <Text style={styles.trialTitle}>Coba gratis {TRIAL_DAYS} hari</Text>
            <Text variant="small" style={{ color: colors.navy }}>
              {signedIn ? 'Semua fitur Premium, tanpa biaya. Sekali per akun.' : 'Buat akun dulu, lalu trial Premium langsung ditawarkan.'}
            </Text>
          </View>
          <Text style={styles.trialGo}>{signedIn ? 'Mulai ›' : 'Buat akun ›'}</Text>
        </Pressable>
      ) : null}

      <Text variant="label" style={{ color: colors.premiumText, opacity: 0.7, marginTop: 4 }}>PILIH PAKET</Text>
      {PREMIUM_PLANS.map((p) => {
        const sel = plan === p.code;
        return (
          <Pressable key={p.code} onPress={() => setPlan(p.code)} accessibilityRole="radio" accessibilityState={{ selected: sel }}>
            <Surface row gap={12} style={{ backgroundColor: sel ? '#3A3550' : 'transparent', borderColor: sel ? colors.gold : '#4A4462', borderWidth: 1.5 }}>
              <View style={{ flex: 1, gap: 2 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text variant="h3" tone="inverse">{p.title}</Text>
                  {p.badge ? (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{p.badge}</Text>
                    </View>
                  ) : null}
                </View>
                <Text variant="small" tone="inverseMuted">
                  {p.months > 1 ? `± ${rupiah(Math.round(p.price / p.months))}/bulan · ` : ''}
                  {p.note}
                </Text>
              </View>
              <Text variant="h3" tone="inverse">{rupiah(p.price)}</Text>
            </Surface>
          </Pressable>
        );
      })}

      {message ? (
        <Surface tone="warning">
          <Text variant="small" tone="warning">{message}</Text>
        </Surface>
      ) : null}

      <Button
        title={premium ? `Perpanjang · ${rupiah(selected.price)}` : `Langganan · ${rupiah(selected.price)}`}
        kind="gold"
        loading={busy}
        onPress={() => void buy()}
      />
      {purchaseIsSimulated ? (
        <Text variant="small" tone="inverseMuted" align="center">
          SIMULASI PEMBAYARAN: belum ada uang yang ditagih. Premium langsung aktif di HP ini.
        </Text>
      ) : null}

      <Surface style={styles.ticket}>
        <Text variant="bodyBold">Hanya butuh satu jenis tes?</Text>
        <Text variant="small" tone="muted">
          Beli tiket Simulasi Tes {rupiah(TICKET_PRICE)} untuk 1 kali tryout: mendengarkan saja, kosakata saja, atau menyusun kata saja.
        </Text>
        <Button title="Lihat Simulasi Tes" kind="secondary" size="sm" onPress={() => router.replace('/tes')} />
      </Surface>

      {ENV.demo ? (
        <>
          <Surface tone="warning">
            <Text variant="small" tone="warning">VERSI DEMO: tombol di bawah hanya mengubah status premium server di perangkat ini.</Text>
          </Surface>
          <Button
            title={state.profile.premium ? 'Matikan premium (mode uji)' : 'Aktifkan premium (mode uji)'}
            kind="secondary"
            onPress={() => {
              updateProfile({ premium: !state.profile.premium });
              close();
            }}
          />
        </>
      ) : null}

      <Text variant="small" tone="inverseMuted" align="center">Materi, cerita, dan flashcard tetap gratis.</Text>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  active: { backgroundColor: '#FFF1C9', borderColor: colors.gold },
  trial: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.gold, borderRadius: 18, padding: 14 },
  trialTitle: { fontFamily: fonts.extrabold, fontSize: 16, color: colors.navy },
  trialGo: { fontFamily: fonts.extrabold, fontSize: 15, color: colors.navy },
  badge: { backgroundColor: colors.gold, borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontFamily: fonts.extrabold, fontSize: 10.5, color: colors.navy },
  ticket: { gap: 6 },
});