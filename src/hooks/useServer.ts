// MODE SERVER (opsi B: server menjadi penentu).
//
// useServerMode(): true jika pengguna sudah login DAN aplikasi tidak offline.
//   - true  → pertemuan berikutnya, isi materi, latihan, cerita, dan kartu jatuh tempo
//             diambil dari server (src/services/server/serverApi.ts)
//   - false → tamu / offline: aplikasi memakai mesin lokal seperti sebelumnya
//
// useServerQuery(): ambil data dari server dengan status loading / error / muat ulang.
//   Contoh: const next = useServerQuery(() => serverApi.nextMeeting(), [], { enabled: serverMode });

import { ENV } from '@/config/env';
import { userMessage } from '@/services/api/errors';
import { useApp } from '@/store/AppStore';
import { useCallback, useEffect, useRef, useState, type DependencyList } from 'react';

export function useServerMode(): boolean {
  const { state } = useApp();
  return !ENV.offlineOnly && state.auth.status === 'signed_in';
}

export type ServerQuery<T> = {
  data: T | undefined;
  loading: boolean;
  error: string | null;
  reload: () => void;
};

export function useServerQuery<T>(fetcher: () => Promise<T>, deps: DependencyList, opts: { enabled?: boolean } = {}): ServerQuery<T> {
  const enabled = opts.enabled ?? true;
  const [data, setData] = useState<T | undefined>(undefined);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const fetchRef = useRef(fetcher);
  fetchRef.current = fetcher;

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    let alive = true;
    setLoading(true);
    setError(null);
    fetchRef
      .current()
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(userMessage(e)))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, tick, ...deps]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, loading, error, reload };
}