// LAYAR BELI TIKET SIMULASI — v6.1 (dibuka dari chip 🎟 kanan atas tab Simulasi Tes).
// 1 tiket = 1 kali Simulasi lengkap JFT-Basic, Rp 10.000 (harga di config/pricing.ts).
// Langganan Premium membuka simulasi lengkap tanpa batas, tanpa tiket.
// Pembayaran masih SIMULASI (lihat services/purchase.ts).
// ?dari=simulasi → setelah membeli, langsung ke layar simulasi.

import { Button, Surface, Text } from '@/components/atoms';
import { TopBar } from '@/components/molecules';
import { ScreenTemplate } from '@/components/templates';
import { rupiah, TICKET_PACKS, TICKET_PRICE } from '@/config/pricing';
import { useContent } from '@/hooks/useContent';
import { useToast } from '@/hooks/useToast';
import { confirmPurchase, purchaseIsSimulated } from '@/services/purchase';
import { useApp } from '@/store/AppStore';
import { questionSetsFor } from '@/store/selectors';
import { colors, fonts, radius } from '@/theme/index';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

export default function TiketScreen() {
  const params = useLocalSearchParams<{ dari?: string }>();
  const { state, addTickets } = useApp();
  const { content } = useContent();
  const toast = useToast();
  const set = questionSetsFor(content, 'JFT')[0];
  const [qty, setQty] = useState(TICKET_PACKS[0]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const total = TICKET_PRICE * qty;
  const have = state.entitlements.tickets;
  const fromSim = params.dari === 'simulasi';
  const close = () => (router.canGoBack() ? router.back() : router.replace('/tes'));

  const buy = async () => {
    setBusy(true);
    setMessage(null);
    const res = await confirmPurchase(`${qty} tiket Simulasi Tes`, total);
    setBusy(false);
    if (!res.ok) {
      if (res.message) setMessage(res.message);
      return;
    }
    addTickets(qty);
    toast(`${qty} tiket simulasi ditambahkan 🎟`);
    if (fromSim) router.replace('/simulasi');
    else close();
  };

  return (
    <ScreenTemplate header={<TopBar title="Beli tiket simulasi" onBack={close} backIcon="close" />}>
      <View style={styles.ticket}>
        <View style={styles.ticketLeft}>
          <Text style={styles.ticketIcon}>🎟</Text>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="bodyBold">Tiket Simulasi Tes</Text>
          <Text variant="small" tone="muted">
            1 tiket = 1 kali Simulasi lengkap JFT-Basic{set ? ` (${set.questions.length} soal · ${set.minutes} menit · ${set.sections.length} bagian)` : ''}.
          </Text>
          <Text variant="small" tone={have > 0 ? 'green' : 'muted'} style={{ fontFamily: fonts.bold }}>
            Tiket kamu sekarang: {have}
          </Text>
        </View>
        <Text variant="bodyBold">{rupiah(TICKET_PRICE)}</Text>
      </View>

      <Text variant="label" style={{ marginTop: 6 }}>JUMLAH TIKET</Text>
      <View style={styles.row}>
        {TICKET_PACKS.map((n) => (
          <Pressable key={n} onPress={() => setQty(n)} style={[styles.qty, qty === n && styles.qtyOn]} accessibilityRole="radio" accessibilityState={{ selected: qty === n }}>
            <Text variant="bodyBold" style={qty === n ? { color: '#FFFFFF' } : undefined}>{n} tiket</Text>
            <Text variant="small" style={qty === n ? { color: 'rgba(255,255,255,0.8)' } : { color: colors.ink2 }}>{rupiah(TICKET_PRICE * n)}</Text>
          </Pressable>
        ))}
      </View>

      <Surface tone="warning" gap={4}>
        <Text variant="small">• Tiket terpakai saat kamu menekan <Text variant="small" style={{ fontFamily: fonts.bold }}>Mulai simulasi</Text>.</Text>
        <Text variant="small">• Tiket tidak hangus dan bisa dipakai kapan saja.</Text>
        <Text variant="small">• Simulasi pertama selalu gratis 1 kali.</Text>
      </Surface>

      {message ? (
        <Surface tone="warning">
          <Text variant="small" tone="warning">{message}</Text>
        </Surface>
      ) : null}

      <Button title={`Bayar ${rupiah(total)}`} loading={busy} onPress={() => void buy()} />
      {purchaseIsSimulated ? (
        <Text variant="small" tone="faint" align="center">SIMULASI PEMBAYARAN: belum ada uang yang ditagih. Tiket langsung masuk di HP ini.</Text>
      ) : null}

      <Pressable onPress={() => router.replace('/premium')} style={styles.promo} accessibilityRole="button">
        <View style={{ flex: 1 }}>
          <Text style={styles.promoTitle}>Sering latihan simulasi?</Text>
          <Text variant="small" style={{ color: 'rgba(255,255,255,0.75)' }}>Langganan Premium: simulasi lengkap tanpa batas, tanpa tiket, plus pembahasan tiap soal.</Text>
        </View>
        <Text style={styles.promoTitle}>›</Text>
      </Pressable>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  ticket: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.red,
    borderRadius: radius.lg,
    padding: 14,
  },
  ticketLeft: { width: 48, height: 48, borderRadius: 14, backgroundColor: colors.redSoft, alignItems: 'center', justifyContent: 'center' },
  ticketIcon: { fontSize: 26, lineHeight: 32 },
  row: { flexDirection: 'row', gap: 10 },
  qty: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  qtyOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  promo: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.navy, borderRadius: 18, padding: 14, marginTop: 4 },
  promoTitle: { fontFamily: fonts.extrabold, fontSize: 14, color: '#FFFFFF' },
});