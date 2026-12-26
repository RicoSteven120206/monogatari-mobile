import { ENV } from '@/config/env';
import { ApiError, errorFromResponse, errorOf } from './errors';

type Config = {
  getToken: () => Promise<string | null>;
  onUnauthorized: () => void;
};

let config: Config = {
  getToken: async () => null,
  onUnauthorized: () => {},
};

/** Dipanggil sekali saat aplikasi mulai (oleh authService). */
export function configureApiClient(partial: Partial<Config>) {
  config = { ...config, ...partial };
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type RequestOptions = {
  method?: HttpMethod;
  /** dikirim sebagai JSON */
  body?: unknown;
  /** dikirim sebagai application/x-www-form-urlencoded (dipakai jika body kosong) */
  form?: Record<string, string>;
  /** false = jangan kirim token (misalnya untuk login). Bawaan: true */
  auth?: boolean;
  /** query string, contoh { version: 3 } → ?version=3 */
  query?: Record<string, string | number | boolean | undefined>;
  timeoutMs?: number;
};

export function buildUrl(path: string, query?: RequestOptions['query']): string {
  const p = path.startsWith('/') ? path : `/${path}`;
  let url = `${ENV.apiUrl}${p}`;
  if (query) {
    const qs = Object.entries(query)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
      .join('&');
    if (qs) url += `?${qs}`;
  }
  return url;
}

async function readBody(res: Response): Promise<unknown> {
  if (res.status === 204) return undefined;
  const text = await res.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text; // bukan JSON (misalnya halaman error HTML)
  }
}

function encodeForm(form: Record<string, string>): string {
  return Object.entries(form)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
}

/** Kirim request. Mengembalikan Response asli; melempar ApiError hanya untuk offline/jaringan/timeout. */
async function send(path: string, opts: RequestOptions): Promise<Response> {
  if (ENV.offlineOnly) throw errorOf('offline');

  const { method = 'GET', body, form, auth = true, query, timeoutMs = ENV.timeoutMs } = opts;

  const headers: Record<string, string> = { Accept: 'application/json' };
  let payload: string | undefined;
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  } else if (form) {
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
    payload = encodeForm(form);
  }
  if (auth) {
    const token = await config.getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(buildUrl(path, query), { method, headers, body: payload, signal: controller.signal });
  } catch (e) {
    const aborted = (e as { name?: string })?.name === 'AbortError';
    throw errorOf(aborted ? 'timeout' : 'network');
  } finally {
    clearTimeout(timer);
  }
}

export async function apiRequest<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const res = await send(path, opts);
  const data = await readBody(res);

  if (!res.ok) {
    const err = errorFromResponse(res.status, data);
    if (err.kind === 'unauthorized' && opts.auth !== false) config.onUnauthorized();
    throw err;
  }

  return data as T;
}

export type RawResult = {
  ok: boolean;
  status: number;        // 0 = tidak ada respons (offline / jaringan / timeout)
  ms: number;            // lama request
  url: string;
  data: unknown;         // JSON dari server, atau teks, atau pesan error
};

/** Request yang TIDAK melempar error dan TIDAK memicu logout. Untuk diagnosa. */
export async function apiRaw(path: string, opts: RequestOptions = {}): Promise<RawResult> {
  const started = Date.now();
  const url = buildUrl(path, opts.query);
  try {
    const res = await send(path, opts);
    const data = await readBody(res);
    return { ok: res.ok, status: res.status, ms: Date.now() - started, url, data };
  } catch (e) {
    const message = e instanceof ApiError ? e.message : String(e);
    return { ok: false, status: 0, ms: Date.now() - started, url, data: message };
  }
}

export { ApiError };
