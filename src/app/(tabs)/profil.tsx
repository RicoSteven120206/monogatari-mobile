// TAB PROFIL — v7 (dari prototype revisi, lembar 4).
//   1. kartu akun (nama + email, atau "Tamu" dengan tombol Masuk / Buat akun)
//   2. status langganan (Premium / trial / gratis) → layar Premium
//   3. PERANGKAT: HP ini (nama model + id perangkat). Aturan 1 akun = 1 perangkat ditegakkan server (Paket 4);
//      di sini ditampilkan supaya pengguna tahu perangkat mana yang aktif.
//   4. menu: tiket simulasi, tanggal ujian (kalender), jadwal belajar, pengaturan lainnya, keluar
//   5. (khusus web/PWA) kartu "Pasang di layar utama" + status offline + periksa pembaruan
// Pengaturan lengkap (suara, tahap bantuan, alat demo) tetap di /pengaturan.

import { Button, Icon, Text, type IconName } from '@/components/atoms';
import { ExamDateSheet, InstallAppCard, examLongDate } from '@/components/organisms';
import { Column, Columns, ScreenTemplate } from '@/components/templates';
import { ENV } from '@/config/env';
import { PREMIUM_PLANS, rupiah } from '@/config/pricing';
import { USER_TEST } from '@/config/userTest';
import { useAuth } from '@/hooks/useAuth';
import { useSync } from '@/hooks/useSync';
import { useToast } from '@/hooks/useToast';
import { formatTanggal } from '@/lib/date';
import { UjiProfil } from '@/screens/uji/UjiTabs';
import { webDeviceName } from '@/services/pwa';
import { getDeviceId } from '@/services/sync/deviceId';
import { useApp } from '@/store/AppStore';
import { isPremium, onTrial, premiumUntil } from '@/store/selectors';
import { colors, fonts, radius, space } from '@/theme/index';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, View } from 'react-native';

/** Nama perangkat ini dari informasi sistem (tanpa library tambahan). */
function deviceName(): string {
  const c = (Platform.constants ?? {}) as Record<string, unknown>;
  if (Platform.OS === 'android') {
    const brand = typeof c.Brand === 'string' ? c.Brand : '';
    const model = typeof c.Model === 'string' ? c.Model : '';
    const name = `${brand ? brand[0].toUpperCase() + brand.slice(1) : ''} ${model}`.trim();
    return name || 'HP Android';
  }
  if (Platform.OS === 'ios') return 'iPhone / iPad';
  return webDeviceName();
}

function confirm(title: string, message: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Batal', style: 'cancel' },
    { text: 'Keluar', style: 'destructive', onPress: onYes },
  ]);
}

function MenuRow({
  icon,
  title,
  value,
  onPress,
  danger,
  last,
}: {
  icon: IconName;
  title: string;
  value?: string;
  onPress: () => void;
  danger?: boolean;
  last?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.menuRow, !last && styles.menuBorder, pressed && { opacity: 0.7 }]}>
      <Icon name={icon} size={19} color={danger ? colors.danger : colors.ink2} />
      <Text variant="bodyBold" style={{ flex: 1, color: danger ? colors.danger : colors.ink, fontSize: 14.5 }}>
        {title}
      </Text>
      {value ? (
        <Text variant="small" tone="muted" style={{ fontFamily: fonts.semibold }}>
          {value}
        </Text>
      ) : null}
      <Icon name="chevron-forward" size={16} color={colors.ink3} />
    </Pressable>
  );
}

// v8 · Paket C: mode uji coba → tampilan data contoh (lihat src/screens/uji/UjiTabs.tsx).
// Dibungkus di komponen terpisah supaya urutan hook layar asli tidak berubah.
export default function ProfilScreenRoute() {
  return USER_TEST ? <UjiProfil /> : <ProfilScreen />;
}

function ProfilScreen() {
  const { state, updateProfile } = useApp();
  const auth = useAuth();
  const sync = useSync();
  const toast = useToast();
  const [deviceId, setDeviceId] = useState<string>('');
  const [calendarOpen, setCalendarOpen] = useState(false);

  useEffect(() => {
    void getDeviceId().then(setDeviceId);
  }, []);

  const p = state.profile;
  const signedIn = state.auth.status === 'signed_in';
  const name = auth.user?.name || p.name || 'Tamu';
  const premium = isPremium(state);
  const trialing = onTrial(state);
  const until = premiumUntil(state);
  const plan = PREMIUM_PLANS.find((x) => x.code === state.entitlements.localPlan);

  const logout = () => {
    const warn =
      sync.pending > 0
        ? `Masih ada ${sync.pending} perubahan yang belum terkirim. Jika sedang offline, perubahan itu akan hilang.`
        : 'Data belajar di perangkat ini akan dihapus. Progres di server tetap aman.';
    confirm('Keluar dari akun?', warn, () => void auth.logout());
  };

  return (
    <ScreenTemplate edges={['top']} gap={space.md} wide>
      <Text variant="h1" accessibilityRole="header">
        Profil
      </Text>

      {/* v8 · Paket B: desktop = kiri (akun, langganan, perangkat) · kanan (aplikasi & menu) */}
      <Columns>
        <Column>
          {/* ----- akun ----- */}
          <View style={styles.card}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{name.trim()[0]?.toUpperCase() ?? 'T'}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="h3">{name}</Text>
              <Text variant="small" tone="muted">
                {signedIn
                  ? (auth.user?.email ?? '')
                  : Platform.OS === 'web'
                    ? 'Belum masuk akun · data hanya di browser ini'
                    : 'Belum masuk akun · data hanya di HP ini'}
              </Text>
            </View>
          </View>
          {!signedIn ? (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Button title="Masuk" kind="secondary" onPress={() => router.push({ pathname: '/masuk', params: { mode: 'masuk' } })} />
              </View>
              <View style={{ flex: 1 }}>
                <Button title="Buat akun" onPress={() => router.push({ pathname: '/masuk', params: { mode: 'daftar' } })} />
              </View>
            </View>
          ) : null}

          {/* ----- langganan ----- */}
          <Pressable onPress={() => router.push('/premium')} style={styles.sub} accessibilityRole="button">
            <View style={styles.subIcon}>
              <Icon name="star" size={20} color={colors.gold} />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="bodyBold" tone="inverse">
                {premium ? (trialing ? 'Trial Premium' : `Premium${plan ? ` ${plan.title}` : ''}`) : 'Paket gratis'}
              </Text>
              <Text variant="small" tone="inverseMuted">
                {premium
                  ? until
                    ? `Aktif sampai ${formatTanggal(until.slice(0, 10))}`
                    : 'Aktif'
                  : `Premium mulai ${rupiah(PREMIUM_PLANS[0].price)}/bulan`}
              </Text>
            </View>
            <Text style={styles.subGo}>{premium ? 'Kelola' : 'Lihat'}</Text>
          </Pressable>

          {/* ----- perangkat ----- */}
          <Text variant="label" style={{ marginTop: 4 }}>
            PERANGKAT
          </Text>
          <View style={styles.box}>
            <View style={styles.deviceRow}>
              <View style={styles.deviceIcon}>
                <Icon name={Platform.OS === 'web' ? 'globe-outline' : 'phone-portrait-outline'} size={19} color={colors.green} />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="bodyBold">{deviceName()}</Text>
                <Text variant="small" tone="muted">
                  Perangkat ini{deviceId ? ` · id ${deviceId.slice(0, 8)}` : ''}
                </Text>
              </View>
              <View style={styles.activeTag}>
                <Text style={styles.activeTagText}>Aktif</Text>
              </View>
            </View>
            <Text variant="small" tone="muted" style={styles.deviceNote}>
              1 akun hanya untuk 1 perangkat. Pengecekan otomatis (HP lain keluar saat kamu masuk di HP baru) aktif setelah server
              diperbarui{signedIn ? '.' : ', dan hanya untuk pengguna yang masuk akun.'}
            </Text>
          </View>
        </Column>
        <Column>
          {/* ----- aplikasi web (PWA) ----- */}
          {Platform.OS === 'web' ? (
            <>
              <Text variant="label" style={{ marginTop: 4 }}>
                APLIKASI
              </Text>
              <InstallAppCard />
            </>
          ) : null}

          {/* ----- menu ----- */}
          <View style={styles.box}>
            <MenuRow
              icon="ticket-outline"
              title="Tiket simulasi"
              value={String(state.entitlements.tickets)}
              onPress={() => router.push('/tiket')}
            />
            <MenuRow
              icon="calendar-outline"
              title="Tanggal ujian"
              value={p.examDate ? examLongDate(p.examDate).split(', ')[1] : 'Belum diatur'}
              onPress={() => setCalendarOpen(true)}
            />
            <MenuRow
              icon="time-outline"
              title="Jadwal belajar"
              value={p.studyTime ?? 'Atur'}
              onPress={() => router.push({ pathname: '/onboarding', params: { edit: '1' } })}
            />
            <MenuRow icon="settings-outline" title="Pengaturan lainnya" onPress={() => router.push('/pengaturan')} last={!signedIn} />
            {signedIn ? <MenuRow icon="log-out-outline" title="Keluar" onPress={logout} danger last /> : null}
          </View>

          <Text variant="small" tone="faint" align="center">
            Monogatari{Platform.OS === 'web' ? ' Web' : ''}
            {ENV.demo ? ' · versi demo' : ''}
          </Text>

          <ExamDateSheet
            visible={calendarOpen}
            value={p.examDate ?? null}
            onClose={() => setCalendarOpen(false)}
            onPick={(key) => {
              setCalendarOpen(false);
              updateProfile({ examDate: key });
              toast(key ? `Tanggal ujian disimpan: ${formatTanggal(key)}` : 'Tanggal ujian dikosongkan');
            }}
          />
        </Column>
      </Columns>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: 14,
  },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.extrabold, fontSize: 22, color: '#FFFFFF' },
  sub: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.navy, borderRadius: 20, padding: 14 },
  subIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: 'rgba(242,182,50,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  subGo: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.gold },
  box: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, paddingHorizontal: 14 },
  deviceRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13 },
  deviceIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTag: { backgroundColor: colors.greenSoft, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  activeTagText: { fontFamily: fonts.bold, fontSize: 12, color: colors.green },
  deviceNote: { borderTopWidth: 1, borderTopColor: colors.line, paddingVertical: 10, lineHeight: 18 },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13 },
  menuBorder: { borderBottomWidth: 1, borderBottomColor: colors.line },
});