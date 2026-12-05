import { apiRequest } from './client';
import type {
    AuthResponse,
    CheckoutRequest,
    CheckoutResponse,
    ContentBundleDto,
    ContentVersionResponse,
    LoginRequest,
    MeResponse,
    PaymentStatusDto,
    PlanDto,
    ProfileDto,
    ProgressResponse,
    RegisterRequest,
    SubscriptionDto,
    SyncRequest,
    SyncResponse,
} from './types';

export const api = {
  // ----- Auth -----
  login: (body: LoginRequest) =>
    apiRequest<AuthResponse>('/auth/login', { method: 'POST', body, auth: false }),

  register: (body: RegisterRequest) =>
    apiRequest<AuthResponse>('/auth/register', { method: 'POST', body, auth: false }),

  logout: () =>
    apiRequest<void>('/auth/logout', { method: 'POST' }),

  // ----- Akun -----
  me: () =>
    apiRequest<MeResponse>('/me'),

  updateProfile: (body: ProfileDto) =>
    apiRequest<ProfileDto>('/me/profile', { method: 'PUT', body }),

  subscription: () =>
    apiRequest<SubscriptionDto>('/me/subscription'),

  progress: () =>
    apiRequest<ProgressResponse>('/me/progress'),

  // ----- Konten (dari admin) -----
  contentVersion: () =>
    apiRequest<ContentVersionResponse>('/content/version', { auth: false }),

  content: (version: number) =>
    apiRequest<ContentBundleDto>('/content', { auth: false, query: { version }, timeoutMs: 60_000 }),

  // ----- Sinkron progres -----
  sync: (body: SyncRequest) =>
    apiRequest<SyncResponse>('/sync', { method: 'POST', body, timeoutMs: 30_000 }),

  // ----- Pembayaran (sandbox) -----
  plans: () =>
    apiRequest<PlanDto[]>('/plans', { auth: false }),

  checkout: (body: CheckoutRequest) =>
    apiRequest<CheckoutResponse>('/checkout', { method: 'POST', body }),

  paymentStatus: (paymentId: string) =>
    apiRequest<PaymentStatusDto>(`/payments/${encodeURIComponent(paymentId)}`),
};

export type Api = typeof api;