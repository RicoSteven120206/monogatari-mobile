import { formatDate } from '@/lib/date';
import { colors } from '@/theme/index';
import { StyleSheet, View } from 'react-native';
import { Button, Icon, Surface, Text } from '../atoms';

export type SyncStatusCardProps = {
  authStatus: 'guest' | 'signed_in' | 'expired';
  pending: number;
  syncing: boolean;
  lastSyncedAt: string | null;
  lastError: string | null;
  offlineMode?: boolean;         // EXPO_PUBLIC_OFFLINE_ONLY=true
  onSync: () => void;
  onLogin: () => void;
};

function time(iso: string): string {
  const d = new Date(iso);
  return `${formatDate(d)} ${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`;
}

export function SyncStatusCard({
  authStatus,
  pending,
  syncing,
  lastSyncedAt,
  lastError,
  offlineMode = false,
  onSync,
  onLogin,
}: SyncStatusCardProps) {
  if (offlineMode) {
    return (
      <Surface tone="paper">
        <Text variant="h3">Mode offline</Text>
        <Text variant="small" tone="muted">Progres disimpan di perangkat ini saja.</Text>
      </Surface>
    );
  }

  if (authStatus !== 'signed_in') {
    const expired = authStatus === 'expired';
    return (
      <Surface tone={expired ? 'warning' : 'info'}>
        <Text variant="h3">{expired ? 'Sesi berakhir' : 'Simpan progresmu'}</Text>
        <Text variant="small" tone="muted">
          {expired
            ? `Masuk lagi agar ${pending} perubahan bisa dikirim ke server.`
            : 'Buat akun agar progres aman saat ganti HP dan bisa dibuka di web.'}
        </Text>
        <Button title={expired ? 'Masuk lagi' : 'Buat akun / Masuk'} kind={expired ? 'dark' : 'primary'} onPress={onLogin} style={styles.btn} />
      </Surface>
    );
  }

  const ok = pending === 0 && !lastError;
  return (
    <Surface tone={ok ? 'success' : lastError ? 'warning' : 'default'}>
      <View style={styles.row}>
        <Icon
          name={ok ? 'checkmark-circle' : lastError ? 'cloud-offline' : 'sync'}
          size={22}
          color={ok ? colors.green : lastError ? colors.warningText : colors.orange}
        />
        <View style={styles.body}>
          <Text variant="h3" tone={ok ? 'green' : 'default'}>
            {syncing ? 'Mengirim progres…' : ok ? 'Tersinkron' : `${pending} perubahan menunggu`}
          </Text>
          <Text variant="small" tone="muted">
            {lastError ?? (lastSyncedAt ? `Terakhir ${time(lastSyncedAt)}` : 'Belum pernah sinkron')}
          </Text>
        </View>
      </View>
      {!ok ? <Button title="Sinkron sekarang" kind="secondary" size="sm" loading={syncing} onPress={onSync} style={styles.btn} /> : null}
    </Surface>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  body: { flex: 1, gap: 2 },
  btn: { marginTop: 8 },
});