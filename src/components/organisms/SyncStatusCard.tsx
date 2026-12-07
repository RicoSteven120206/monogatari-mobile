import { formatDate } from '@/lib/date';
import type { AuthUser } from '@/store/types';
import { colors } from '@/theme/index';
import { StyleSheet, View } from 'react-native';
import { Button, Surface, Text } from '../atoms';

export type SyncStatusCardProps = {
  authStatus: 'guest' | 'signed_in' | 'expired';
  user?: AuthUser | null;
  pending: number;
  syncing: boolean;
  lastSyncedAt: string | null;
  lastError: string | null;
  offlineMode?: boolean;         // EXPO_PUBLIC_OFFLINE_ONLY=true
  onSync: () => void;
  onLogin: (mode: 'masuk' | 'daftar') => void;
  onLogout?: () => void;
  logoutBusy?: boolean;
};

function time(iso: string): string {
  const d = new Date(iso);
  return `${formatDate(d)} ${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`;
}

export function SyncStatusCard({
  authStatus,
  user,
  pending,
  syncing,
  lastSyncedAt,
  lastError,
  offlineMode = false,
  onSync,
  onLogin,
  onLogout,
  logoutBusy,
}: SyncStatusCardProps) {
  if (offlineMode) {
    return (
      <Surface gap={4}>
        <Text variant="bodyBold">Mode offline</Text>
        <Text variant="small" tone="muted">Progres hanya tersimpan di HP ini. Akun belum bisa dipakai di versi ini.</Text>
      </Surface>
    );
  }

  if (authStatus === 'guest') {
    return (
      <Surface gap={4}>
        <Text variant="bodyBold">Kamu belum punya akun</Text>
        <Text variant="small" tone="muted">
          Progres hanya tersimpan di HP ini. Buat akun supaya kartu dan progres aman walau HP hilang atau ganti HP.
        </Text>
        <View style={styles.row2}>
          <Button title="Masuk" kind="secondary" onPress={() => onLogin('masuk')} style={styles.flex1} />
          <Button title="Buat akun" onPress={() => onLogin('daftar')} style={styles.flex2} />
        </View>
      </Surface>
    );
  }

  const expired = authStatus === 'expired';
  const bad = expired || !!lastError;
  const line = syncing
    ? '⏳ Menyinkronkan…'
    : expired
      ? `⚠️ Sesi berakhir. Masuk lagi agar ${pending} perubahan terkirim.`
      : lastError
        ? `⚠️ Gagal sinkron: ${lastError}`
        : pending > 0
          ? `☁️ ${pending} perubahan menunggu dikirim`
          : `☁️ Tersinkron · ${lastSyncedAt ? time(lastSyncedAt) : 'belum pernah'}`;

  return (
    <Surface gap={10}>
      <View style={styles.acct}>
        <View style={styles.avatar}>
          <Text variant="h3" tone="red">{(user?.name || '?').slice(0, 1).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="bodyBold">{user?.name ?? 'Akun'}</Text>
          <Text variant="small" tone="muted">{user?.email}</Text>
        </View>
      </View>
      <View style={[styles.sync, bad && styles.syncBad]}>
        <Text variant="small" tone={bad ? 'danger' : 'muted'}>{line}</Text>
      </View>
      <View style={styles.row2}>
        <Button title="Keluar" kind="secondary" loading={logoutBusy} onPress={onLogout} style={styles.flex1} />
        {expired ? (
          <Button title="Masuk lagi" onPress={() => onLogin('masuk')} style={styles.flex2} />
        ) : (
          <Button title="Sinkronkan sekarang" kind="secondary" disabled={syncing} onPress={onSync} style={styles.flex2} />
        )}
      </View>
    </Surface>
  );
}

const styles = StyleSheet.create({
  row2: { flexDirection: 'row', gap: 10, marginTop: 8 },
  flex1: { flex: 1 },
  flex2: { flex: 1.6 },
  acct: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.redSoft, alignItems: 'center', justifyContent: 'center' },
  sync: { backgroundColor: colors.paper, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12 },
  syncBad: { backgroundColor: colors.dangerSoft },
});