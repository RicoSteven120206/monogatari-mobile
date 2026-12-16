import { Button, Surface, Text } from '@/components/atoms';
import { TopBar } from '@/components/molecules';
import { ScreenTemplate } from '@/components/templates';
import { ENV } from '@/config/env';
import { api } from '@/services/api/endpoints';
import { userMessage } from '@/services/api/errors';
import type { PlanDto } from '@/services/api/types';
import { fetchMe } from '@/services/auth/authService';
import { useApp } from '@/store/AppStore';
import { colors } from '@/theme/index';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

// Harga masih HIPOTESIS (H3). Dipakai jika /plans belum tersedia.
const FALLBACK_PLANS: PlanDto[] = [
  { code: 'premium_3m', title: '3 bulan', price: 99000, months: 3 },
  { code: 'premium_1m', title: '1 bulan', price: 29000, months: 1 },
];

const BENEFITS = [
  'Simulasi tanpa batas',
  'Pembahasan tiap soal',
  'Analisis bagian lemah',
  'Soal salah jadi flashcard',
  'Rencana belajar sampai hari ujian',
];

const rupiah = (n: number) => `Rp${n.toLocaleString('id-ID')}`;

export default function PremiumScreen() {
  const { state, updateProfile, applySession } = useApp();
  const [plans, setPlans] = useState<PlanDto[]>(FALLBACK_PLANS);
  const [plan, setPlan] = useState(FALLBACK_PLANS[0].code);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [waitingPayment, setWaitingPayment] = useState(false);

  const signedIn = state.auth.status === 'signed_in';
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  useEffect(() => {
    if (ENV.offlineOnly) return;
    api
      .plans()
      .then((p) => {
        if (p.length > 0) {
          setPlans(p);
          setPlan(p[0].code);
        }
      })
      .catch(() => {}); // pakai harga cadangan
  }, []);

  const checkout = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await api.checkout({ plan_code: plan, return_url: Linking.createURL('/premium') });
      await Linking.openURL(res.redirect_url);
      setWaitingPayment(true);
    } catch (e) {
      setMessage(userMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const checkStatus = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const me = await fetchMe();
      applySession(me);
      if (me.subscription.active) close();
      else setMessage('Pembayaran belum terkonfirmasi. Coba cek lagi sebentar lagi.');
    } catch (e) {
      setMessage(userMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const months = plans.find((p) => p.code === plan)?.months ?? 1;
  const perMonth = Math.round((plans.find((p) => p.code === plan)?.price ?? 0) / months);

  return (
    <ScreenTemplate background={colors.premium} header={<TopBar title="Premium" onBack={close} backIcon="close" inverse />}>
      <Text variant="h1" tone="inverse">Siap di hari ujian, bukan cuma hafal</Text>
      <View style={{ gap: 6 }}>
        {BENEFITS.map((b) => (
          <Text key={b} color={colors.premiumText}>✓ {b}</Text>
        ))}
      </View>

      {plans.map((p) => {
        const sel = plan === p.code;
        return (
          <Pressable key={p.code} onPress={() => setPlan(p.code)} accessibilityRole="radio" accessibilityState={{ selected: sel }}>
            <Surface row gap={12} style={{ backgroundColor: sel ? '#3A3550' : 'transparent', borderColor: sel ? colors.gold : '#4A4462', borderWidth: 1.5 }}>
              <View style={{ flex: 1 }}>
                <Text variant="h3" tone="inverse">{p.title}</Text>
                {p.months > 1 ? <Text variant="small" tone="inverseMuted">± {rupiah(Math.round(p.price / p.months))}/bulan</Text> : null}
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

      {ENV.demo ? (
        <>
          <Surface tone="warning">
            <Text variant="small" tone="warning">
              VERSI DEMO: tombol di bawah hanya mengubah status premium di perangkat ini, tanpa pembayaran.
            </Text>
          </Surface>
          <Button
            title={state.profile.premium ? 'Matikan premium (mode uji)' : 'Aktifkan premium (mode uji)'}
            kind={ENV.offlineOnly ? 'gold' : 'secondary'}
            onPress={() => { updateProfile({ premium: !state.profile.premium }); close(); }}
          />
        </>
      ) : null}

      {ENV.offlineOnly ? (
        ENV.demo ? null : (
          <Surface tone="warning">
            <Text variant="small" tone="warning">Pembayaran belum tersedia. Coba lagi setelah aplikasi diperbarui.</Text>
          </Surface>
        )
      ) : !signedIn ? (
        <Button title="Masuk dulu untuk berlangganan" kind="gold" onPress={() => router.push('/masuk')} />
      ) : waitingPayment ? (
        <Button title="Saya sudah bayar, cek status" kind="gold" loading={busy} onPress={() => void checkStatus()} />
      ) : (
        <Button title={`Bayar ${rupiah(plans.find((p) => p.code === plan)?.price ?? 0)}`} kind="gold" loading={busy} onPress={() => void checkout()} />
      )}

      <Text variant="small" tone="inverseMuted" align="center">
        {months > 1 ? `Setara ${rupiah(perMonth)} per bulan. ` : ''}Materi, cerita, dan flashcard tetap gratis.
      </Text>
    </ScreenTemplate>
  );
}