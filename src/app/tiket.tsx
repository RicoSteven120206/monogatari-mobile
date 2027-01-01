// LAYAR BELI TIKET SIMULASI — v7 (dibuka dari chip tiket kanan atas tab Simulasi Tes).
// Harga baru dari config/pricing.ts: 1 tiket Rp 15.000 · 3 tiket Rp 39.000 (Rp 13.000/tiket).
// 1 tiket = 1 kali Simulasi lengkap JFT-Basic. Batas simulasi dengan tiket: 2 per hari (ditegakkan di Paket 3).
// Langganan Premium: simulasi tanpa tiket + pembahasan.
// Pembayaran masih SIMULASI (lihat services/purchase.ts).
// ?dari=simulasi → setelah membeli, langsung ke layar simulasi.

import { Button, Icon, Surface, Text, type IconName } from '@/components/atoms';
import { TopBar } from '@/components/molecules';
import { ScreenTemplate } from '@/components/templates';
import { PREMIUM_PLANS, rupiah, SIM_DAILY_LIMIT_PREMIUM, SIM_DAILY_LIMIT_TICKET, TICKET_PACKS } from '@/config/pricing';
import { useContent } from '@/hooks/useContent';
import { useToast } from '@/hooks/useToast';
import { confirmPurchase, purchaseIsSimulated } from '@/services/purchase';
import { useApp } from '@/store/AppStore';
import { questionSetsFor } from '@/store/selectors';
import { colors, fonts } from '@/theme/index';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

export default function TiketScreen() {
  const params = useLocalSearchParams<{ dari?: string }>();
  const { state, addTickets } = useApp();
  const { content } = useContent();
  const toast = useToast();
  const set = questionSetsFor(content, 'JFT')[0];
  // paket terbesar (paling hemat) terpilih lebih dulu
  const [packIndex, setPackIndex] = useState(TICKET_PACKS.length - 1);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const pack = TICKET_PACKS[packIndex];
  const single = TICKET_PACKS[0];
  const have = state.entitlements.tickets;
  const fromSim = params.dari === 'simulasi';
  const threeMonth = PREMIUM_PLANS.find((p) => p.code === 'premium_3m') ?? PREMIUM_PLANS[0];
  const close = () => (router.canGoBack() ? router.back() : router.replace('/tes'));

  const rules: { icon: IconName; text: string }[] = [
    {
      icon: 'ticket-outline',
      text: `1 tiket = 1 simulasi penuh${set ? ` (${set.questions.length} soal · ${set.minutes} menit)` : ''}`,
    },
    { icon: 'time-outline', text: 'Tiket tidak hangus, pakai kapan saja' },
    { icon: 'calendar-outline', text: `Maks. ${SIM_DAILY_LIMIT_TICKET} simulasi per hari dengan tiket` },
  ];

  const buy = async () => {
    setBusy(true);
    setMessage(null);
    const res = await confirmPurchase(`${pack.count} tiket Simulasi Tes`, pack.price);
    setBusy(false);
    if (!res.ok) {
      if (res.message) setMessage(res.message);
      return;
    }
    addTickets(pack.count);
    toast(`${pack.count} tiket simulasi ditambahkan`);
    if (fromSim) router.replace('/simulasi');
    else close();
  };

  return (
    <ScreenTemplate header={<TopBar title="Beli tiket simulasi" onBack={close} backIcon="close" />} gap={14}>
      <View style={styles.balance}>
        <Icon name="ticket" size={20} color={colors.red} />
        <Text variant="bodyBold" style={{ flex: 1 }}>Tiketmu sekarang</Text>
        <Text style={styles.balanceNum}>{have}</Text>
      </View>

      <View style={styles.packs}>
        {TICKET_PACKS.map((p, i) => {
          const on = i === packIndex;
          const per = Math.round(p.price / p.count);
          const saved = single.price * p.count - p.price;
          return (
            <Pressable
              key={p.count}
              onPress={() => setPackIndex(i)}
              style={[styles.pack, on && styles.packOn]}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${p.count} tiket, ${rupiah(p.price)}`}>
              {p.badge ? (
                <View style={styles.packBadge}>
                  <Text style={styles.packBadgeText}>{p.badge}</Text>
                </View>
              ) : null}
              <View style={styles.packIcon}>
                <Icon name="ticket-outline" size={24} color={colors.red} />
              </View>
              <Text variant="h3">{p.count} tiket</Text>
              <Text style={styles.packPrice}>{rupiah(p.price)}</Text>
              <Text variant="small" tone="muted" align="center" style={{ minHeight: 34 }}>
                {p.count > 1 ? `${rupiah(per)}/tiket\nhemat ${rupiah(saved)}` : '1 simulasi penuh'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Surface gap={10}>
        {rules.map((r) => (
          <View key={r.text} style={styles.rule}>
            <Icon name={r.icon} size={18} color={colors.ink2} />
            <Text variant="small" style={{ flex: 1, color: colors.ink }}>{r.text}</Text>
          </View>
        ))}
      </Surface>

      {message ? (
        <Surface tone="warning">
          <Text variant="small" tone="warning">{message}</Text>
        </Surface>
      ) : null}

      <Button title={`Bayar ${rupiah(pack.price)}`} loading={busy} onPress={() => void buy()} />
      <Text variant="small" tone="faint" align="center">
        {purchaseIsSimulated
          ? 'SIMULASI PEMBAYARAN: belum ada uang yang ditagih. Tiket langsung masuk di HP ini.'
          : 'Pembayaran lewat Google Play.'}
      </Text>

      <Pressable onPress={() => router.replace('/premium')} style={styles.promo} accessibilityRole="button">
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.promoTitle}>Sering latihan?</Text>
          <Text variant="small" style={{ color: 'rgba(255,255,255,0.78)' }}>
            Premium {threeMonth.title} {rupiah(threeMonth.price)}: {SIM_DAILY_LIMIT_PREMIUM} simulasi/hari + pembahasan. Setara ±{' '}
            {Math.round(threeMonth.price / single.price)} tiket.
          </Text>
        </View>
        <Icon name="chevron-forward" size={20} color={colors.gold} />
      </Pressable>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  balance: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  balanceNum: { fontFamily: fonts.extrabold, fontSize: 18, color: colors.ink },
  packs: { flexDirection: 'row', gap: 10, marginTop: 8 },
  pack: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 22,
    paddingHorizontal: 10,
    paddingTop: 16,
    paddingBottom: 12,
  },
  packOn: { borderWidth: 2, borderColor: colors.red },
  packBadge: { position: 'absolute', top: -11, right: 14, backgroundColor: colors.red, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3 },
  packBadgeText: { fontFamily: fonts.extrabold, fontSize: 11.5, color: '#FFFFFF' },
  packIcon: { width: 46, height: 46, borderRadius: 15, backgroundColor: colors.redSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  packPrice: { fontFamily: fonts.extrabold, fontSize: 20, color: colors.red },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  promo: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.navy, borderRadius: 18, padding: 14, marginTop: 4 },
  promoTitle: { fontFamily: fonts.extrabold, fontSize: 15, color: '#FFFFFF' },
});