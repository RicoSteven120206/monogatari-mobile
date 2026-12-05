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
  body?: unknown;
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

export async function apiRequest<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  if (ENV.offlineOnly) throw errorOf('offline');

  const { method = 'GET', body, auth = true, query, timeoutMs = ENV.timeoutMs } = opts;

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    const token = await config.getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res: Response;
  try {
    res = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (e) {
    const aborted = (e as { name?: string })?.name === 'AbortError';
    throw errorOf(aborted ? 'timeout' : 'network');
  } finally {
    clearTimeout(timer);
  }

  const data = await readBody(res);

  if (!res.ok) {
    const err = errorFromResponse(res.status, data);
    if (err.kind === 'unauthorized' && auth) config.onUnauthorized();
    throw err;
  }

  return data as T;
}

export { ApiError };
