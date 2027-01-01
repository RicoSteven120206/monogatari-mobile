// LAYAR PREMIUM — v7.
// - Harga baru dari src/config/pricing.ts: 1 bulan Rp 45.000 · 3 bulan Rp 89.000 · 6 bulan Rp 159.000.
//   Setiap paket menampilkan harga per bulan & persen hemat (dihitung otomatis).
// - Benefit dirapikan menjadi tabel "Gratis vs Premium".
// - Free trial 7 hari: sekali per pengguna (juga ditawarkan lewat pop up setelah membuat akun).
// - Pembelian: PURCHASE_MODE 'simulasi' → konfirmasi lalu premium aktif di HP ini tanpa uang
//   sungguhan. Pembayaran asli (Google Play Billing) dikerjakan di Paket 4.
// - Versi DEMO: tetap ada tombol mode uji untuk menyalakan/mematikan premium.

import { Button, Icon, Surface, Text } from '@/components/atoms';
import { TopBar } from '@/components/molecules';
import { ScreenTemplate } from '@/components/templates';
import { ENV } from '@/config/env';
import {
  DEFAULT_PLAN,
  ENERGY_ENABLED,
  FREE_ENERGY_PER_DAY,
  FREE_SIMULATIONS,
  PREMIUM_PLANS,
  pricePerMonth,
  rupiah,
  savingPercent,
  SIM_DAILY_LIMIT_PREMIUM,
  TICKET_PRICE,
  TRIAL_DAYS,
  type PlanCode,
} from '@/config/pricing';
import { useToast } from '@/hooks/useToast';
import { formatTanggal } from '@/lib/date';
import { confirmPurchase, purchaseIsSimulated } from '@/services/purchase';
import { useApp } from '@/store/AppStore';
import { canStartTrial, isPremium, onTrial, premiumUntil } from '@/store/selectors';
import { colors, fonts } from '@/theme/index';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

/** Nilai sel tabel: true = centang, false = tidak ada, teks = keterangan. */
type Cell = boolean | string;

const BENEFITS: { label: string; free: Cell; premium: Cell }[] = [
  ...(ENERGY_ENABLED ? [{ label: 'Energi pertemuan baru', free: `${FREE_ENERGY_PER_DAY}/hari`, premium: 'tanpa batas' }] : []),
  { label: 'Materi, cerita & latihan', free: true, premium: true },
  { label: 'Flashcard interaktif', free: true, premium: '+ target ujian' },
  { label: 'Simulasi penuh JFT-Basic', free: `${FREE_SIMULATIONS}×, lalu tiket`, premium: `${SIM_DAILY_LIMIT_PREMIUM}× / hari` },
  { label: 'Pembahasan tiap soal', free: false, premium: true },
  { label: 'Analisis bagian lemah', free: 'ringkas', premium: 'lengkap' },
];

function CellView({ value, premium }: { value: Cell; premium?: boolean }) {
  if (value === true) return <Icon name="checkmark" size={18} color={premium ? colors.green : colors.ink3} />;
  if (value === false) return <Text variant="small" tone="faint" style={{ fontFamily: fonts.bold }}>—</Text>;
  return (
    <Text variant="small" align="center" style={{ fontSize: 12, fontFamily: premium ? fonts.extrabold : fonts.semibold, color: premium ? colors.red : colors.ink2 }}>
      {value}
    </Text>
  );
}

export default function PremiumScreen() {
  const { state, updateProfile, startTrial, activatePremium } = useApp();
  const toast = useToast();
  const [plan, setPlan] = useState<PlanCode>(DEFAULT_PLAN);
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
    toast(`Premium ${selected.title} aktif`);
    close();
  };

  const trial = () => {
    startTrial();
    toast(`Trial Premium ${TRIAL_DAYS} hari aktif`);
    close();
  };

  return (
    <ScreenTemplate header={<TopBar title="Premium" onBack={close} backIcon="close" />} gap={12}>
      <Text variant="h1">Latihan simulasi tiap hari, lengkap dengan pembahasan</Text>

      {premium ? (
        <Surface row gap={12} style={styles.active}>
          <View style={styles.activeIcon}>
            <Icon name="star" size={20} color={colors.gold} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="bodyBold" tone="inverse">{trialing ? 'Trial Premium aktif' : 'Premium aktif'}</Text>
            <Text variant="small" tone="inverseMuted">
              {until ? `Berlaku sampai ${formatTanggal(until.slice(0, 10))}.` : 'Berlaku tanpa batas waktu.'}
              {trialing ? ' Setelah trial selesai, akun kembali ke paket gratis.' : ''}
            </Text>
          </View>
        </Surface>
      ) : null}

      {trialAvailable ? (
        <Pressable
          onPress={signedIn ? trial : () => router.push({ pathname: '/masuk', params: { mode: 'daftar' } })}
          style={({ pressed }) => [styles.trial, pressed && { opacity: 0.9 }]}
          accessibilityRole="button">
          <Icon name="gift-outline" size={24} color={colors.navy} />
          <View style={{ flex: 1 }}>
            <Text style={styles.trialTitle}>Coba gratis {TRIAL_DAYS} hari</Text>
            <Text variant="small" style={{ color: colors.navy }}>
              {signedIn ? 'Semua fitur Premium. Tidak ditagih otomatis.' : 'Buat akun dulu, lalu trial Premium langsung ditawarkan.'}
            </Text>
          </View>
          <Text style={styles.trialGo}>{signedIn ? 'Mulai ›' : 'Buat akun ›'}</Text>
        </Pressable>
      ) : null}

      <Text variant="label" style={{ marginTop: 2 }}>PILIH PAKET</Text>
      {PREMIUM_PLANS.map((p) => {
        const sel = plan === p.code;
        const save = savingPercent(p);
        return (
          <Pressable
            key={p.code}
            onPress={() => setPlan(p.code)}
            accessibilityRole="radio"
            accessibilityState={{ selected: sel }}
            accessibilityLabel={`${p.title}, ${rupiah(p.price)}`}
            style={[styles.plan, sel && styles.planOn]}>
            <View style={[styles.radio, sel && styles.radioOn]} />
            <View style={{ flex: 1, gap: 2 }}>
              <View style={styles.planTop}>
                <Text variant="h3">{p.title}</Text>
                {p.badge ? (
                  <View style={[styles.badge, p.code === 'premium_6m' ? styles.badgeGreen : styles.badgeGold]}>
                    <Text style={[styles.badgeText, { color: p.code === 'premium_6m' ? colors.green : colors.kotobaText }]}>{p.badge}</Text>
                  </View>
                ) : null}
              </View>
              <Text variant="small" tone="muted">
                {p.months > 1 ? `≈ ${rupiah(pricePerMonth(p))}/bln · hemat ${save}%` : p.note}
              </Text>
            </View>
            <Text variant="h3">{rupiah(p.price)}</Text>
          </Pressable>
        );
      })}

      <View style={styles.table}>
        <View style={styles.tr}>
          <Text variant="label" style={{ flex: 1 }}>YANG KAMU DAPAT</Text>
          <Text variant="label" align="center" style={styles.colFree}>Gratis</Text>
          <Text variant="label" align="center" style={[styles.colPrem, styles.premHead]}>Premium</Text>
        </View>
        {BENEFITS.map((b, i) => (
          <View key={b.label} style={[styles.tr, styles.trBody, i === BENEFITS.length - 1 && { borderBottomWidth: 0 }]}>
            <Text variant="small" style={styles.rowLabel}>{b.label}</Text>
            <View style={styles.colFree}><CellView value={b.free} /></View>
            <View style={[styles.colPrem, styles.premCell]}><CellView value={b.premium} premium /></View>
          </View>
        ))}
      </View>

      {message ? (
        <Surface tone="warning">
          <Text variant="small" tone="warning">{message}</Text>
        </Surface>
      ) : null}

      <Button
        title={`${premium ? 'Perpanjang' : 'Langganan'} ${selected.title} · ${rupiah(selected.price)}`}
        loading={busy}
        onPress={() => void buy()}
      />
      <Text variant="small" tone="faint" align="center">
        {purchaseIsSimulated
          ? 'SIMULASI PEMBAYARAN: belum ada uang yang ditagih. Premium langsung aktif di HP ini.'
          : 'Diperpanjang otomatis · batalkan kapan saja di Google Play.'}
      </Text>

      <Pressable onPress={() => router.replace('/tiket')} style={styles.ticket} accessibilityRole="button">
        <View style={styles.ticketIcon}>
          <Icon name="ticket-outline" size={20} color={colors.red} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="bodyBold">Hanya ingin simulasi sesekali?</Text>
          <Text variant="small" tone="muted">
            Tiket mulai {rupiah(TICKET_PRICE)} · kamu punya {state.entitlements.tickets} tiket
          </Text>
        </View>
        <Icon name="chevron-forward" size={18} color={colors.ink3} />
      </Pressable>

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

      <Text variant="small" tone="faint" align="center">Materi, cerita, dan flashcard tetap gratis.</Text>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  active: { backgroundColor: colors.navy, borderColor: colors.navy, alignItems: 'center' },
  activeIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(242,182,50,0.18)', alignItems: 'center', justifyContent: 'center' },
  trial: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.gold, borderRadius: 18, padding: 14 },
  trialTitle: { fontFamily: fonts.extrabold, fontSize: 16, color: colors.navy },
  trialGo: { fontFamily: fonts.extrabold, fontSize: 15, color: colors.navy },
  plan: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  planOn: { borderWidth: 2, borderColor: colors.red, paddingHorizontal: 13, paddingVertical: 11 },
  planTop: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.line2 },
  radioOn: { borderWidth: 6, borderColor: colors.red },
  badge: { borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2 },
  badgeGold: { backgroundColor: colors.kotobaSoft },
  badgeGreen: { backgroundColor: colors.greenSoft },
  badgeText: { fontFamily: fonts.extrabold, fontSize: 11 },
  table: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 18, paddingHorizontal: 14, overflow: 'hidden', marginTop: 4 },
  tr: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9 },
  trBody: { borderBottomWidth: 1, borderBottomColor: colors.line, minHeight: 42 },
  rowLabel: { flex: 1, fontFamily: fonts.semibold, color: colors.ink, paddingRight: 6 },
  colFree: { width: 78, alignItems: 'center' },
  colPrem: { width: 88, alignItems: 'center' },
  premHead: { color: colors.red },
  premCell: { backgroundColor: colors.redSoft, alignSelf: 'stretch', justifyContent: 'center', marginVertical: -9, paddingVertical: 9, paddingHorizontal: 4 },
  ticket: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 18,
    padding: 14,
    marginTop: 4,
  },
  ticketIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.redSoft, alignItems: 'center', justifyContent: 'center' },
});