import { configureApiClient } from '../api/client';
import { api } from '../api/endpoints';
import { ApiError, errorOf } from '../api/errors';
import type { MeResponse, UserDto } from '../api/types';
import { clearToken, getToken, setToken } from './tokenStorage';

// ---------- sambungkan client dengan token ----------
type Listener = () => void;
const unauthorizedListeners = new Set<Listener>();

configureApiClient({
  getToken,
  onUnauthorized: () => {
    // token ditolak server → hapus, lalu beri tahu store (Langkah 5) untuk keluar
    void clearToken();
    unauthorizedListeners.forEach((fn) => fn());
  },
});

/** Daftarkan fungsi yang dipanggil saat token ditolak server. Mengembalikan fungsi untuk berhenti. */
export function onSessionExpired(fn: Listener): () => void {
  unauthorizedListeners.add(fn);
  return () => unauthorizedListeners.delete(fn);
}

// ---------- validasi isian (sebelum dikirim ke server) ----------
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD = 8;

export type FieldErrors = Partial<Record<'name' | 'email' | 'password', string>>;

export function validateLogin(email: string, password: string): FieldErrors {
  const e: FieldErrors = {};
  if (!EMAIL_RE.test(email.trim())) e.email = 'Format email belum benar.';
  if (!password) e.password = 'Kata sandi wajib diisi.';
  return e;
}

export function validateRegister(name: string, email: string, password: string): FieldErrors {
  const e: FieldErrors = validateLogin(email, password);
  if (!name.trim()) e.name = 'Nama wajib diisi.';
  if (password && password.length < MIN_PASSWORD) e.password = `Kata sandi minimal ${MIN_PASSWORD} karakter.`;
  return e;
}

function throwIfInvalid(errors: FieldErrors) {
  if (Object.keys(errors).length > 0) {
    throw new ApiError('validation', 'Ada isian yang belum benar.', 0, errors as Record<string, string>);
  }
}

// ---------- aksi akun ----------
export async function login(email: string, password: string): Promise<UserDto> {
  throwIfInvalid(validateLogin(email, password));
  const res = await api.login({ email: email.trim().toLowerCase(), password });
  await setToken(res.token);
  return res.user;
}

export async function register(name: string, email: string, password: string): Promise<UserDto> {
  throwIfInvalid(validateRegister(name, email, password));
  const res = await api.register({ name: name.trim(), email: email.trim().toLowerCase(), password });
  await setToken(res.token);
  return res.user;
}

/** Keluar: beri tahu server (jika bisa), lalu hapus token di HP. */
export async function logout(): Promise<void> {
  try {
    await api.logout();
  } catch {
    // tetap keluar walaupun server tidak bisa dihubungi
  } finally {
    await clearToken();
  }
}

export async function isLoggedIn(): Promise<boolean> {
  return (await getToken()) !== null;
}

export type SessionResult =
  | { status: 'guest' }                              // belum pernah masuk
  | { status: 'online'; me: MeResponse }             // token valid, data akun terbaru
  | { status: 'offline' }                            // ada token, tapi server tidak terjangkau
  | { status: 'expired' };                           // token ditolak, harus masuk lagi

/**
 * Dipanggil saat aplikasi dibuka.
 * Tidak pernah melempar error, supaya aplikasi tetap bisa dipakai offline.
 */
export async function restoreSession(): Promise<SessionResult> {
  const token = await getToken();
  if (!token) return { status: 'guest' };
  try {
    const me = await api.me();
    return { status: 'online', me };
  } catch (e) {
    if (e instanceof ApiError && e.kind === 'unauthorized') {
      await clearToken();
      return { status: 'expired' };
    }
    return { status: 'offline' };
  }
}

/** Ambil ulang data akun (misalnya setelah membayar). */
export async function fetchMe(): Promise<MeResponse> {
  if (!(await isLoggedIn())) throw errorOf('unauthorized');
  return api.me();
}