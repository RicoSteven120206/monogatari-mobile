import type { ErrorBodyDto } from './types';

export type ApiErrorKind =
  | 'offline'       // aplikasi diatur offline (EXPO_PUBLIC_OFFLINE_ONLY=true)
  | 'network'       // tidak ada internet / server tidak bisa dihubungi
  | 'timeout'       // server terlalu lama menjawab
  | 'unauthorized'  // 401: belum login / token kedaluwarsa
  | 'forbidden'     // 403
  | 'not_found'     // 404
  | 'validation'    // 400/422: isian salah
  | 'rate_limited'  // 429
  | 'server'        // 5xx
  | 'unknown';

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number;                       // 0 jika tidak ada respons
  readonly fieldErrors: Record<string, string>;  // pesan per isian form

  constructor(kind: ApiErrorKind, message: string, status = 0, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
    this.fieldErrors = fieldErrors;
  }

  /** true jika permintaan layak dicoba lagi nanti (tanpa mengubah apa pun). */
  get retryable(): boolean {
    return this.kind === 'network' || this.kind === 'timeout' || this.kind === 'server' || this.kind === 'rate_limited';
  }
}

const DEFAULT_MESSAGE: Record<ApiErrorKind, string> = {
  offline: 'Aplikasi sedang dalam mode offline.',
  network: 'Tidak bisa terhubung ke server. Periksa koneksi internet.',
  timeout: 'Server terlalu lama menjawab. Coba lagi sebentar lagi.',
  unauthorized: 'Sesi berakhir. Silakan masuk lagi.',
  forbidden: 'Kamu tidak punya akses untuk ini.',
  not_found: 'Data tidak ditemukan.',
  validation: 'Ada isian yang belum benar.',
  rate_limited: 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.',
  server: 'Server sedang bermasalah. Coba lagi nanti.',
  unknown: 'Terjadi kesalahan. Coba lagi.',
};

export function kindFromStatus(status: number): ApiErrorKind {
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'not_found';
  if (status === 400 || status === 422) return 'validation';
  if (status === 429) return 'rate_limited';
  if (status >= 500) return 'server';
  return 'unknown';
}

/** Buat ApiError dari respons HTTP yang gagal. */
export function errorFromResponse(status: number, body: unknown): ApiError {
  const kind = kindFromStatus(status);
  const b = (body && typeof body === 'object' ? body : {}) as ErrorBodyDto;

  const fieldErrors: Record<string, string> = {};
  if (b.errors && typeof b.errors === 'object') {
    for (const [field, msgs] of Object.entries(b.errors)) {
      if (Array.isArray(msgs) && msgs.length > 0) fieldErrors[field] = String(msgs[0]);
    }
  }

  // Pesan validasi dari server biasanya sudah spesifik; pesan lain memakai teks bawaan.
  const message = kind === 'validation' && b.message ? b.message : DEFAULT_MESSAGE[kind];
  return new ApiError(kind, message, status, fieldErrors);
}

export function errorOf(kind: ApiErrorKind, message?: string): ApiError {
  return new ApiError(kind, message ?? DEFAULT_MESSAGE[kind]);
}

/** Ubah error apa pun menjadi teks yang aman ditampilkan ke pengguna. */
export function userMessage(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  return DEFAULT_MESSAGE.unknown;
}