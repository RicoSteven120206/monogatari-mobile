import { Button, Pill, Surface, Text } from '@/components/atoms';
import { ListRow, StatTile } from '@/components/molecules';
import { SyncStatusCard } from '@/components/organisms';
import { ScreenTemplate } from '@/components/templates';
import { ENV } from '@/config/env';
import { useAuth } from '@/hooks/useAuth';
import { useContent } from '@/hooks/useContent';
import { useSync } from '@/hooks/useSync';
import { formatTanggal } from '@/lib/date';
import { useApp } from '@/store/AppStore';
import { activeDaysLast7, helpLevel, masteredCount } from '@/store/selectors';
import type { DailyMinutes, HelpLevel } from '@/store/types';
import { router } from 'expo-router';
import { Alert, Platform, View } from 'react-native';

const HELP_TEXT: Record<HelpLevel, string> = {
  1: 'Tahap 1 · romaji + arti',
  2: 'Tahap 2 · hanya arti',
  3: 'Tahap 3 · tanpa bantuan',
};

/** Konfirmasi yang bekerja di Android & web. */
function confirm(title: string, message: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Batal', style: 'cancel' },
    { text: 'Ya', style: 'destructive', onPress: onYes },
  ]);
}

export default function ProfilScreen() {
  const { state, updateProfile, resetAll } = useApp();
  const { content } = useContent();
  const sync = useSync();
  const auth = useAuth();
  const { profile } = state;
  const level = helpLevel(state);

  const cycleHelp = () => {
    const order: ('auto' | HelpLevel)[] = ['auto', 1, 2, 3];
    updateProfile({ helpMode: order[(order.indexOf(profile.helpMode) + 1) % order.length] });
  };
  const cycleTarget = () => {
    const order: DailyMinutes[] = [10, 15, 20];
    updateProfile({ dailyMinutes: order[(order.indexOf(profile.dailyMinutes) + 1) % order.length] });
  };

  const logout = () => {
    const warn =
      sync.pending > 0
        ? `Masih ada ${sync.pending} perubahan yang belum terkirim. Jika sedang offline, perubahan itu akan hilang.`
        : 'Data belajar di perangkat ini akan dihapus. Progres di server tetap aman.';
    confirm('Keluar dari akun?', warn, () => void auth.logout());
  };

  return (
    <ScreenTemplate edges={['top']}>
      <Text variant="h1">Profil</Text>

      <Surface row gap={12}>
        <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: '#FBE6E1', alignItems: 'center', justifyContent: 'center' }}>
          <Text variant="h2" tone="red">{(profile.name || '?').slice(0, 1).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="h3">{profile.name || 'Teman'}</Text>
          <Text variant="small" tone="muted">{auth.user ? auth.user.email : 'Belum masuk akun'}</Text>
        </View>
        {profile.premium ? <Pill text="PREMIUM" tone="premium" /> : null}
      </Surface>

      <SyncStatusCard
        authStatus={state.auth.status}
        pending={sync.pending}
        syncing={sync.syncing}
        lastSyncedAt={sync.lastSyncedAt}
        lastError={sync.lastError}
        offlineMode={ENV.offlineOnly}
        onSync={() => void sync.syncNow()}
        onLogin={() => router.push('/masuk')}
      />

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <StatTile value={Object.keys(state.cards).length} label="kartu" />
        <StatTile value={masteredCount(state)} label="dikuasai" tone="green" />
        <StatTile value={`${activeDaysLast7(state)}/7`} label="hari aktif" />
      </View>

      {!profile.premium ? (
        <ListRow icon="star" badgeTone="premium" title="Premium" subtitle="Simulasi tanpa batas & pembahasan" onPress={() => router.push('/premium')} />
      ) : profile.premiumUntil ? (
        <ListRow icon="star" badgeTone="premium" title="Premium aktif" subtitle={`Sampai ${formatTanggal(profile.premiumUntil.slice(0, 10))}`} />
      ) : null}

      <Text variant="label">Belajar</Text>
      <ListRow
        icon="school"
        title="Ujian"
        subtitle={profile.exam === 'JFT' ? 'JFT-Basic' : 'JLPT N4'}
        right={<Text variant="small" tone="muted">ganti</Text>}
        onPress={() => updateProfile({ exam: profile.exam === 'JFT' ? 'N4' : 'JFT' })}
      />
      <ListRow
        icon="calendar"
        title="Tanggal ujian & target"
        subtitle={profile.examDate ? formatTanggal(profile.examDate) : 'Belum diisi'}
        right={<Text variant="small" tone="muted">ubah</Text>}
        onPress={() => router.push({ pathname: '/onboarding', params: { edit: '1' } })}
      />
      <ListRow
        badge="あ"
        title="Tahap bantuan cerita"
        subtitle={profile.helpMode === 'auto' ? `Otomatis (sekarang ${HELP_TEXT[level]})` : HELP_TEXT[profile.helpMode]}
        right={<Text variant="small" tone="muted">ganti</Text>}
        onPress={cycleHelp}
      />
      <ListRow
        icon="timer"
        title="Target harian"
        subtitle={`${profile.dailyMinutes} menit`}
        right={<Text variant="small" tone="muted">ganti</Text>}
        onPress={cycleTarget}
      />

      <Text variant="label">Lainnya</Text>
      <Surface gap={3}>
        <Text variant="h3">Kredit</Text>
        <Text variant="small" tone="muted">Data kata: JMdict (EDRDG), lisensi CC BY-SA 4.0.</Text>
        <Text variant="small" tone="muted">Ilustrasi: Irasutoya (penggunaan non-komersial).</Text>
        <Text variant="small" tone="muted">Penjadwalan: ts-fsrs (open-spaced-repetition, MIT).</Text>
        <Text variant="small" tone="muted">Konten versi {content.version === 0 ? 'bawaan' : content.version} · aplikasi 2.0.0</Text>
      </Surface>

      {state.auth.status === 'guest' ? (
        <Button
          title="Hapus semua data di perangkat"
          kind="secondary"
          onPress={() => confirm('Hapus semua data?', 'Progres, kartu, dan riwayat di perangkat ini akan dihapus.', () => void resetAll())}
        />
      ) : (
        <Button title="Keluar" kind="secondary" icon="log-out" loading={auth.busy} onPress={logout} />
      )}
    </ScreenTemplate>
  );
}