import { ApiError, userMessage } from '@/services/api/errors';
import * as auth from '@/services/auth/authService';
import { getDeviceId } from '@/services/sync/deviceId';
import { pullProgress, pushOutbox } from '@/services/sync/syncService';
import { useApp } from '@/store/AppStore';
import { useCallback, useState } from 'react';

type FieldErrors = Record<string, string>;

export function useAuth() {
  const { state, applySession, mergeRemoteProgress, applySyncResult, resetAll } = useApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const run = useCallback(async (task: () => Promise<void>): Promise<boolean> => {
    setBusy(true);
    setError(null);
    setFieldErrors({});
    try {
      await task();
      return true;
    } catch (e) {
      setError(userMessage(e));
      if (e instanceof ApiError) setFieldErrors(e.fieldErrors);
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  /** Setelah token tersimpan: ambil akun + progres dari server. */
  const afterSignIn = useCallback(async () => {
    const me = await auth.fetchMe();
    applySession(me);
    try {
      mergeRemoteProgress(await pullProgress());
    } catch {
      // progres server gagal diambil: tetap masuk, progres HP tidak hilang
    }
  }, [applySession, mergeRemoteProgress]);

  const login = useCallback(
    (email: string, password: string) =>
      run(async () => {
        await auth.login(email, password);
        await afterSignIn();
      }),
    [run, afterSignIn],
  );

  const register = useCallback(
    (name: string, email: string, password: string) =>
      run(async () => {
        await auth.register(name, email, password);
        await afterSignIn();
      }),
    [run, afterSignIn],
  );

  const logout = useCallback(
    () =>
      run(async () => {
        // kirim sisa progres dulu agar tidak hilang
        if (state.outbox.length > 0 && state.auth.status === 'signed_in') {
          const res = await pushOutbox(state.outbox, await getDeviceId());
          applySyncResult(res.accepted, res.error?.message ?? null);
        }
        await auth.logout();
        await resetAll();
      }),
    [run, state.outbox, state.auth.status, applySyncResult, resetAll],
  );

  const clearErrors = useCallback(() => {
    setError(null);
    setFieldErrors({});
  }, []);

  return {
    status: state.auth.status,
    user: state.auth.status === 'guest' ? null : state.auth.user,
    busy,
    error,
    fieldErrors,
    login,
    register,
    logout,
    clearErrors,
  };
}