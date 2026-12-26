import { BACKEND_FEATURES } from '@/services/api/backendV1';
import { userMessage } from '@/services/api/errors';
import { getDeviceId } from '@/services/sync/deviceId';
import { pullProgress, pushOutbox } from '@/services/sync/syncService';
import { useApp } from '@/store/AppStore';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState as RNAppState } from 'react-native';

const DEBOUNCE_MS = 3_000;
const RETRY_MS = 60_000;

export function useSync({ auto = false }: { auto?: boolean } = {}) {
  const { state, hydrated, applySyncResult, mergeRemoteProgress } = useApp();
  const [syncing, setSyncing] = useState(false);
  const outboxRef = useRef(state.outbox);
  outboxRef.current = state.outbox;

  const signedIn = state.auth.status === 'signed_in';
  const pending = state.outbox.length;

  // v4.6: tombol "Sinkronkan sekarang" juga berjalan saat outbox kosong.
  // Dulu fungsi ini berhenti lebih awal, jadi waktu sinkron tidak pernah dicatat dan
  // Pengaturan menampilkan "Tersinkron · belum pernah" walau akun sudah tersambung.
  // Sekarang: kirim outbox (jika ada) → ambil progres dari server → catat waktu sinkron.
  const syncNow = useCallback(async (): Promise<boolean> => {
    if (!signedIn) return true;
    if (!BACKEND_FEATURES.sync) return true; // backend belum punya /sync
    setSyncing(true);
    try {
      if (outboxRef.current.length > 0) {
        const deviceId = await getDeviceId();
        const res = await pushOutbox(outboxRef.current, deviceId);
        applySyncResult(res.accepted, res.error ? res.error.message : null);
        if (res.error) return false;
      }
      try {
        mergeRemoteProgress(await pullProgress());
        applySyncResult([], null);
        return true;
      } catch (e) {
        applySyncResult([], userMessage(e));
        return false;
      }
    } finally {
      setSyncing(false);
    }
  }, [signedIn, applySyncResult, mergeRemoteProgress]);

  // kirim otomatis setelah ada perubahan (ditunda) + coba lagi jika gagal
  useEffect(() => {
    if (!auto || !hydrated || !signedIn || pending === 0) return;
    const delay = state.sync.lastError ? RETRY_MS : DEBOUNCE_MS;
    const t = setTimeout(() => void syncNow(), delay);
    return () => clearTimeout(t);
  }, [auto, hydrated, signedIn, pending, state.sync.lastError, syncNow]);

  // kirim saat aplikasi kembali ke depan
  useEffect(() => {
    if (!auto) return;
    const sub = RNAppState.addEventListener('change', (s) => {
      if (s === 'active') void syncNow();
    });
    return () => sub.remove();
  }, [auto, syncNow]);

  return {
    syncing,
    pending,
    signedIn,
    lastSyncedAt: state.sync.lastSyncedAt,
    lastError: state.sync.lastError,
    syncNow,
  };
}