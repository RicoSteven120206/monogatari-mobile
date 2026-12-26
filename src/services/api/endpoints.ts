// Daftar semua endpoint backend dalam satu tempat.
// v5 (opsi B): memakai backend tim (Node.js/Fastify /api/v1). Alamatnya ada di backendV1.ts.
// v5.3: body register & login sama persis dengan Swagger (video 17 Des 14:07).
// Endpoint yang belum ada di backend tim (konten sekaligus, sinkron, pembayaran)
// langsung menolak dengan error 'unsupported' TANPA memanggil server,
// sampai BACKEND_FEATURES di backendV1.ts diubah menjadi true.

import { BACKEND_FEATURES, profileBody, readMe, V1 } from './backendV1';
import { apiRequest } from './client';
import { errorOf } from './errors';
import type {
  CheckoutRequest,
  CheckoutResponse,
  ContentBundleDto,
  ContentVersionResponse,
  MeResponse,
  PaymentStatusDto,
  PlanDto,
  ProfileDto,
  ProgressResponse,
  SyncRequest,
  SyncResponse,
} from './types';

const unsupported = <T>(): Promise<T> => Promise.reject(errorOf('unsupported'));

export const api = {
  // ----- Server -----
  health: () => apiRequest<unknown>(V1.health, { auth: false, timeoutMs: 8_000 }),

  // ----- Auth (bentuk JSON mentah; dibaca oleh authService lewat backendV1.ts) -----
  loginJson: (email: string, password: string) =>
    apiRequest<unknown>(V1.login, { method: 'POST', body: { email, password }, auth: false }),

  /** Login gaya OAuth2 FastAPI (form username + password). Dipakai jika loginJson ditolak 422. */
  loginForm: (email: string, password: string) =>
    apiRequest<unknown>(V1.login, { method: 'POST', form: { username: email, password }, auth: false }),

  /** Body PERSIS sesuai Swagger: { name, email, password }. Jangan tambah field lain:
   *  backend bisa gagal (500) jika menerima field yang tidak dikenal. */
  register: (name: string, email: string, password: string) =>
    apiRequest<unknown>(V1.register, { method: 'POST', body: { name, email, password }, auth: false }),

  logout: () => (BACKEND_FEATURES.logout ? apiRequest<void>('/v1/auth/logout', { method: 'POST' }) : Promise.resolve()),

  // ----- Akun -----
  me: async (): Promise<MeResponse> => readMe(await apiRequest<unknown>(V1.me)),

  updateProfile: (body: ProfileDto) => apiRequest<unknown>(V1.profile, { method: 'PATCH', body: profileBody(body) }),

  // ----- Konten sekaligus (belum ada di backend tim) -----
  contentVersion: () =>
    BACKEND_FEATURES.contentBundle ? apiRequest<ContentVersionResponse>('/v1/content/version', { auth: false }) : unsupported<ContentVersionResponse>(),

  content: (version: number) =>
    BACKEND_FEATURES.contentBundle
      ? apiRequest<ContentBundleDto>('/v1/content', { auth: false, query: { version }, timeoutMs: 60_000 })
      : unsupported<ContentBundleDto>(),

  // ----- Sinkron progres (belum ada di backend tim) -----
  sync: (body: SyncRequest) =>
    BACKEND_FEATURES.sync ? apiRequest<SyncResponse>('/v1/sync', { method: 'POST', body, timeoutMs: 30_000 }) : unsupported<SyncResponse>(),

  progress: () => (BACKEND_FEATURES.sync ? apiRequest<ProgressResponse>('/v1/me/progress') : unsupported<ProgressResponse>()),

  // ----- Pembayaran (belum ada di backend tim) -----
  plans: () => (BACKEND_FEATURES.payments ? apiRequest<PlanDto[]>('/v1/plans', { auth: false }) : unsupported<PlanDto[]>()),

  checkout: (body: CheckoutRequest) =>
    BACKEND_FEATURES.payments ? apiRequest<CheckoutResponse>('/v1/checkout', { method: 'POST', body }) : unsupported<CheckoutResponse>(),

  paymentStatus: (paymentId: string) =>
    BACKEND_FEATURES.payments
      ? apiRequest<PaymentStatusDto>(`/v1/payments/${encodeURIComponent(paymentId)}`)
      : unsupported<PaymentStatusDto>(),
};

export type Api = typeof api;