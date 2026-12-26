import { readToken, readUser } from '../api/backendV1';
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
/** Login ke backend; mengembalikan JSON mentah respons login. */
async function requestLogin(email: string, password: string): Promise<unknown> {
  try {
    return await api.loginJson(email, password);
  } catch (e) {
    // 422 = backend meminta format lain (form OAuth2 FastAPI) → coba sekali lagi
    if (e instanceof ApiError && e.status === 422) return api.loginForm(email, password);
    throw e;
  }
}

async function saveTokenFrom(body: unknown): Promise<void> {
  const token = readToken(body);
  if (!token) throw errorOf('unknown', 'Server tidak mengirim token login. Hubungi tim backend.');
  await setToken(token);
}

export async function login(email: string, password: string): Promise<UserDto> {
  throwIfInvalid(validateLogin(email, password));
  const mail = email.trim().toLowerCase();
  const res = await requestLogin(mail, password);
  await saveTokenFrom(res);
  return readUser(res, mail);
}

export async function register(name: string, email: string, password: string): Promise<UserDto> {
  throwIfInvalid(validateRegister(name, email, password));
  const mail = email.trim().toLowerCase();
  const res = await api.register(name.trim(), mail, password);
  if (readToken(res)) {
    await saveTokenFrom(res);
    return readUser(res, mail);
  }
  // backend hanya membuat akun tanpa token → langsung login
  return login(mail, password);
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