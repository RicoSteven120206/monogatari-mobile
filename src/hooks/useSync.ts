import { getDeviceId } from '@/services/sync/deviceId';
import { pushOutbox } from '@/services/sync/syncService';
import { useApp } from '@/store/AppStore';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState as RNAppState } from 'react-native';

const DEBOUNCE_MS = 3_000;
const RETRY_MS = 60_000;

export function useSync({ auto = false }: { auto?: boolean } = {}) {
  const { state, hydrated, applySyncResult } = useApp();
  const [syncing, setSyncing] = useState(false);
  const outboxRef = useRef(state.outbox);
  outboxRef.current = state.outbox;

  const signedIn = state.auth.status === 'signed_in';
  const pending = state.outbox.length;

  const syncNow = useCallback(async (): Promise<boolean> => {
    if (!signedIn || outboxRef.current.length === 0) return true;
    setSyncing(true);
    try {
      const deviceId = await getDeviceId();
      const res = await pushOutbox(outboxRef.current, deviceId);
      applySyncResult(res.accepted, res.error ? res.error.message : null);
      return res.error === null;
    } finally {
      setSyncing(false);
    }
  }, [signedIn, applySyncResult]);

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